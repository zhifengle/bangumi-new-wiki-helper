import {
  getStringValue,
  PersonWikiInfo,
  SingleInfo,
} from '../interface/subjectInfo';
import { PersonSourceDefinition } from '../interface/wiki';
import { getPersonHooks } from '../sites';
import {
  appendExportBtn,
  ControlButtonLabels,
  insertControlBtn,
  mountFloatingControlDock,
  shouldUseFloatingControls,
} from '../sites/core/controls';
import { getPersonData } from '../sites/core/extract';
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

const PERSON_BUTTON_LABELS: ControlButtonLabels = {
  create: '新建人物',
  createWithCheck: '新建人物并查重',
};

// 站点 hook 没给的项才补默认值：人物类型下拉、职业勾选、引用来源
function withDefaults(
  infos: SingleInfo[],
  model: PersonSourceDefinition
): SingleInfo[] {
  const res = [...infos];
  if (model.role !== undefined && !res.some((info) => info.name === 'crt_role')) {
    res.push({ name: 'crt_role', value: String(model.role), category: 'select' });
  }
  if (!res.some((info) => info.category === 'checkbox')) {
    for (const profession of model.professions ?? []) {
      res.push({
        name: `prsn_pro[${profession}]`,
        value: true,
        category: 'checkbox',
      });
    }
  }
  if (!res.some((info) => info.name === '引用来源')) {
    // 只记页面本身的地址，去掉查询串与锚点
    res.push({
      name: '引用来源',
      value: location.origin + location.pathname,
      category: 'listItem',
    });
  }
  return res;
}

function getPersonName(infos: SingleInfo[]): string {
  return getStringValue(
    infos.find((info) => info.category === 'crt_name')?.value
  ).trim();
}

async function collectPersonData(
  model: PersonSourceDefinition,
  runtime: SourceRuntimeAdapter,
  reportSelectorCheck?: ReportSelectorCheck
): Promise<PersonWikiInfo> {
  const infos = withDefaults(
    await getPersonData(model, { root: document, reportSelectorCheck }),
    model
  );
  // 人物允许没有肖像；补抓失败只降级为不带图，不中断新建
  try {
    await runtime.hydratePersonCover?.(infos);
  } catch (error) {
    console.warn('person portrait hydration failed, continuing without it:', error);
  }
  console.info('person info list: ', infos);
  return { infos };
}

const activePersonMounts = new Map<string, () => void>();

export function clearPersonMounts() {
  activePersonMounts.forEach((cleanup) => cleanup());
  activePersonMounts.clear();
}

export async function initSourcePerson(
  model: PersonSourceDefinition,
  runtime: SourceRuntimeAdapter
) {
  activePersonMounts.get(model.key)?.();
  activePersonMounts.delete(model.key);

  const debugSource: DebugSource = {
    id: `person:${model.key}`,
    label: `人物 · ${model.description}`,
    collect: async (report) =>
      buildExportPayload({
        kind: 'person',
        site: model.key,
        sourceUrl: location.href,
        data: await collectPersonData(model, runtime, report),
      }),
  };
  registerPageDebugFallback(debugSource, model);
  const $page = findElement(model.pageSelectors);
  if (!$page) return;
  const $control = findElement(model.controlSelector);
  if (!$control) return;
  const canCreate = await getPersonHooks(model, 'beforeCreate')();
  if (!canCreate) return;
  const handleCreate = async (_e: MouseEvent, shouldCheckDup?: boolean) => {
    const personData = await collectPersonData(model, runtime);
    await runtime.submitPersonCreation({
      siteConfig: model,
      personData,
      queryInfo: { name: getPersonName(personData.infos) },
      shouldCheckDup: !!shouldCheckDup,
    });
  };
  if (shouldUseFloatingControls()) {
    console.info(model.description, ' person content script init (floating)');
    const dock = mountFloatingControlDock({
      siteKey: model.key,
      labels: PERSON_BUTTON_LABELS,
      onCreate: handleCreate,
      onExport: () => openDebugSource(debugSource),
    });
    registerDebugSource(debugSource);
    activePersonMounts.set(model.key, () => dock.destroy());
    return;
  }
  console.info(model.description, ' person content script init');
  const $controls = insertControlBtn($control, handleCreate, PERSON_BUTTON_LABELS);
  if (!$controls) return;
  registerDebugSource(debugSource);
  appendExportBtn($controls, () => openDebugSource(debugSource));
}
