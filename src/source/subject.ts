import { SubjectWikiInfo } from '../interface/subjectInfo';
import { IMsgPayload } from '../interface/types';
import { SubjectSourceDefinition } from '../interface/wiki';
import { getSubjectHooks } from '../sites';
import {
  appendExportBtn,
  FloatingControlDock,
  insertControlBtn,
  mountFloatingControlDock,
} from '../sites/core/controls';
import { getWikiData } from '../sites/core/extract';
import { getQueryInfo } from '../sites/core/search';
import type { ReportSelectorCheck } from '../sites/core/selector';
import { findElement } from '../utils/domUtils';
import {
  buildExportPayload,
  openDebugSource,
  registerDebugSource,
  registerPageDebugFallback,
} from './export';
import type { DebugSource } from './export';
import { SourceRuntimeAdapter } from './runtime';

function normalizeHookResult(
  hookRes: boolean | { payload?: IMsgPayload }
): false | { payload: IMsgPayload } {
  if (!hookRes) {
    return false;
  }
  if (hookRes === true) {
    return {
      payload: {},
    };
  }
  return {
    payload: hookRes.payload || {},
  };
}

// 新建与导出共用同一份抽取结果，保证导出的就是会填进表单的数据
async function collectSubjectData(
  siteConfig: SubjectSourceDefinition,
  runtime: SourceRuntimeAdapter,
  reportSelectorCheck?: ReportSelectorCheck
): Promise<SubjectWikiInfo> {
  const infos = await getWikiData(siteConfig, { reportSelectorCheck });
  await runtime.hydrateSubjectCover?.(infos);
  console.info('wiki info list: ', infos);
  return {
    type: siteConfig.type,
    subtype: siteConfig.subType || 0,
    infos,
  };
}

const activeSubjectMounts = new Map<string, () => void>();
const SPA_SYNC_DELAY_MS = 150;

export function clearSubjectMounts() {
  activeSubjectMounts.forEach((cleanup) => cleanup());
  activeSubjectMounts.clear();
}

export async function initSourceSubject(
  siteConfig: SubjectSourceDefinition,
  runtime: SourceRuntimeAdapter
) {
  activeSubjectMounts.get(siteConfig.key)?.();
  activeSubjectMounts.delete(siteConfig.key);

  const debugSource: DebugSource = {
    id: `subject:${siteConfig.key}`,
    label: `条目 · ${siteConfig.description}`,
    collect: async (report) =>
      buildExportPayload({
        kind: 'subject',
        site: siteConfig.key,
        sourceUrl: location.href,
        data: await collectSubjectData(siteConfig, runtime, report),
      }),
  };
  registerPageDebugFallback(debugSource, siteConfig);

  const useFloating =
    siteConfig.controlMount === 'floating' ||
    Boolean(document.getElementById('__nuxt'));

  if (!useFloating) {
    const $page = findElement(siteConfig.pageSelectors);
    if (!$page) return;
    const $title = findElement(siteConfig.controlSelector);
    if (!$title) return;
    const normalizedHookRes = normalizeHookResult(
      await getSubjectHooks(siteConfig, 'beforeCreate')()
    );
    if (!normalizedHookRes) return;
    const { payload } = normalizedHookRes;
    console.info(siteConfig.description, ' content script init');
    const $controls = insertControlBtn($title, async (_e, shouldCheckDup) => {
      const wikiData = await collectSubjectData(siteConfig, runtime);
      await runtime.submitSubjectCreation({
        siteConfig,
        wikiData,
        queryInfo: getQueryInfo(wikiData.infos),
        payload,
        shouldCheckDup: !!shouldCheckDup,
      });
    });
    if (!$controls) return;
    registerDebugSource(debugSource);
    appendExportBtn($controls, () => openDebugSource(debugSource));
    return;
  }

  let payload: IMsgPayload | null = null;
  let beforeCreateRejected = false;
  let dock: FloatingControlDock | undefined;
  let debugRegistered = false;
  let syncingPromise: Promise<void> | null = null;
  let disposed = false;

  const isTargetPageMatched = () =>
    Boolean(
      findElement(siteConfig.pageSelectors) &&
        findElement(siteConfig.controlSelector)
    );

  const runSyncFloating = async () => {
    if (disposed) return;
    if (!isTargetPageMatched()) {
      dock?.setVisible(false);
      return;
    }
    if (dock) {
      if (!dock.host.isConnected && document.body) {
        document.body.appendChild(dock.host);
      }
      dock.setVisible(true);
      return;
    }
    if (beforeCreateRejected) return;
    if (payload === null) {
      const normalizedHookRes = normalizeHookResult(
        await getSubjectHooks(siteConfig, 'beforeCreate')()
      );
      if (!normalizedHookRes) {
        beforeCreateRejected = true;
        return;
      }
      payload = normalizedHookRes.payload;
    }
    if (disposed || !isTargetPageMatched() || !document.body) return;
    const activePayload = payload;
    console.info(siteConfig.description, ' content script init (floating)');
    dock = mountFloatingControlDock({
      siteKey: siteConfig.key,
      onCreate: async (_e, shouldCheckDup) => {
        const wikiData = await collectSubjectData(siteConfig, runtime);
        await runtime.submitSubjectCreation({
          siteConfig,
          wikiData,
          queryInfo: getQueryInfo(wikiData.infos),
          payload: activePayload,
          shouldCheckDup: !!shouldCheckDup,
        });
      },
      onExport: () => openDebugSource(debugSource),
    });
    if (!debugRegistered) {
      registerDebugSource(debugSource);
      debugRegistered = true;
    }
  };

  const syncFloatingDock = () => {
    if (!syncingPromise) {
      syncingPromise = runSyncFloating().finally(() => {
        syncingPromise = null;
      });
    }
    return syncingPromise;
  };

  await syncFloatingDock();

  if (typeof MutationObserver !== 'undefined' && document.body) {
    let scheduledTimer: ReturnType<typeof setTimeout> | undefined;
    const scheduleSync = () => {
      if (disposed || beforeCreateRejected) return;
      if (scheduledTimer !== undefined) return;
      scheduledTimer = setTimeout(() => {
        scheduledTimer = undefined;
        if (!disposed) {
          void syncFloatingDock();
        }
      }, SPA_SYNC_DELAY_MS);
    };

    const observer = new MutationObserver((mutations) => {
      if (
        dock &&
        mutations.every(
          (m) => m.target === dock!.host || dock!.host.contains(m.target)
        )
      ) {
        return;
      }
      scheduleSync();
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
    window.addEventListener('popstate', scheduleSync);

    activeSubjectMounts.set(siteConfig.key, () => {
      disposed = true;
      observer.disconnect();
      window.removeEventListener('popstate', scheduleSync);
      if (scheduledTimer !== undefined) {
        clearTimeout(scheduledTimer);
        scheduledTimer = undefined;
      }
      dock?.destroy();
    });
  } else {
    activeSubjectMounts.set(siteConfig.key, () => {
      disposed = true;
      dock?.destroy();
    });
  }
}


