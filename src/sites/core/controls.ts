import { htmlToElement } from '../../utils/domUtils';
import { floatingControlsStyle } from './floatingControlsStyle';

export type SubjectControlHandler = (
  event: MouseEvent,
  shouldCheckDup?: boolean
) => Promise<void>;

export type CharacterControlHandler = (event: MouseEvent) => Promise<void>;

export type CharacterSelectionHandler = (
  event: MouseEvent,
  selectedName: string
) => Promise<void>;

export type ExportControlHandler = (event: MouseEvent) => Promise<void>;

export type ControlButtonLabels = {
  create: string;
  createWithCheck: string;
};

const DEFAULT_CONTROL_LABELS: ControlButtonLabels = {
  create: '新建',
  createWithCheck: '新建并查重',
};

const EXPORT_LABEL = '调试数据';
const EXPORTING_LABEL = '提取中...';
const FLOATING_HOST_CLASS = 'e-bnwh-floating-host';
const FLOATING_COLLAPSED_GM_KEY = 'bnwh_floating_controls_collapsed';
const FLOATING_COLLAPSED_STORAGE_KEY = 'bnwh:floating-controls-collapsed';
let showExportButtons = false;
const trackedExportButtons = new Set<HTMLElement>();

function syncExportButton(button: HTMLElement) {
  button.hidden = !showExportButtons;
  if (showExportButtons) button.style.removeProperty('display');
  else button.style.setProperty('display', 'none', 'important');
}

function registerExportButton(button: HTMLElement) {
  trackedExportButtons.add(button);
  syncExportButton(button);
}

export function setExportButtonsVisible(visible: boolean) {
  showExportButtons = visible;
  document
    .querySelectorAll<HTMLElement>('.e-wiki-export-json')
    .forEach(syncExportButton);
  trackedExportButtons.forEach((button) => {
    if (button.isConnected) {
      syncExportButton(button);
    } else {
      trackedExportButtons.delete(button);
    }
  });
}

export function readFloatingCollapsedState(): boolean {
  try {
    if (typeof GM_getValue === 'function') {
      return GM_getValue<boolean>(FLOATING_COLLAPSED_GM_KEY) === true;
    }
  } catch {}
  try {
    return window.localStorage?.getItem(FLOATING_COLLAPSED_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function writeFloatingCollapsedState(collapsed: boolean): void {
  try {
    if (typeof GM_setValue === 'function') {
      GM_setValue(FLOATING_COLLAPSED_GM_KEY, collapsed);
      return;
    }
  } catch {}
  try {
    window.localStorage?.setItem(
      FLOATING_COLLAPSED_STORAGE_KEY,
      collapsed ? '1' : '0'
    );
  } catch {}
}

function bindCreateButtons(
  createButton: HTMLElement,
  duplicateButton: HTMLElement,
  cb: SubjectControlHandler,
  labels: ControlButtonLabels
) {
  createButton.addEventListener('click', async (e) => {
    await cb(e);
  });
  duplicateButton.addEventListener('click', async (e) => {
    if (duplicateButton.innerHTML !== labels.createWithCheck) return;
    duplicateButton.innerHTML = '查重中...';
    try {
      await cb(e, true);
    } catch (e) {
      if (e === 'notmatched') {
        duplicateButton.innerHTML = '未查到条目';
      }
      console.error(e);
    } finally {
      if (duplicateButton.innerHTML === '查重中...') {
        duplicateButton.innerHTML = labels.createWithCheck;
      }
    }
  });
}

function bindExportButton(button: HTMLElement, cb: ExportControlHandler) {
  button.addEventListener('click', async (e) => {
    if (!showExportButtons || button.textContent !== EXPORT_LABEL) return;
    button.textContent = EXPORTING_LABEL;
    try {
      await cb(e);
    } catch (error) {
      console.error(error);
    } finally {
      button.textContent = EXPORT_LABEL;
    }
  });
}

/**
 * 插入控制的按钮
 * @param $t 父节点
 * @param cb 返回 Promise 的回调
 * @param labels 按钮文案，人物等其他来源可以换掉默认的条目文案
 */
export function insertControlBtn(
  $t: Element,
  cb: SubjectControlHandler,
  labels: ControlButtonLabels = DEFAULT_CONTROL_LABELS
) {
  if (!$t) return;
  const $div = document.createElement('div');
  const $s = document.createElement('span');
  $s.classList.add('e-wiki-new-subject');
  $s.innerHTML = labels.create;
  const $search = $s.cloneNode() as HTMLSpanElement;
  $search.innerHTML = labels.createWithCheck;
  $div.appendChild($s);
  $div.appendChild($search);
  $t.insertAdjacentElement('afterend', $div);
  bindCreateButtons($s, $search, cb, labels);
  return $div;
}

/**
 * 在控制按钮容器里追加「调试数据」按钮
 * @param $container insertControlBtn 等返回的容器
 * @param cb 返回 Promise 的回调
 */
export function appendExportBtn($container: Element, cb: ExportControlHandler) {
  if (!$container) return;
  const $s = document.createElement('span');
  $s.classList.add('e-wiki-new-subject', 'e-wiki-export-json');
  $s.textContent = EXPORT_LABEL;
  registerExportButton($s);
  $container.appendChild($s);
  bindExportButton($s, cb);
  return $s;
}

export type FloatingControlDock = {
  host: HTMLDivElement;
  setVisible: (visible: boolean) => void;
  setCollapsed: (collapsed: boolean) => void;
  isCollapsed: () => boolean;
  destroy: () => void;
};

/**
 * 在 document.body 右下角挂载脱离站点框架 DOM 的可收起悬浮操作条（Shadow DOM 隔离样式）
 */
export function mountFloatingControlDock(options: {
  siteKey: string;
  onCreate: SubjectControlHandler;
  onExport?: ExportControlHandler;
  labels?: ControlButtonLabels;
}): FloatingControlDock {
  const labels = options.labels ?? DEFAULT_CONTROL_LABELS;
  const host = document.createElement('div');
  host.className = FLOATING_HOST_CLASS;
  host.dataset.bnwhSite = options.siteKey;

  const shadow = host.attachShadow({ mode: 'open' });
  const exportBtnHtml = options.onExport
    ? `<button type="button" class="e-bnwh-dock-btn e-bnwh-dock-btn-ghost e-wiki-new-subject e-wiki-export-json">${EXPORT_LABEL}</button>`
    : '';
  const root = htmlToElement<HTMLDivElement>(`
    <div class="e-bnwh-dock" role="region" aria-label="Bangumi 条目助手">
      <div class="e-bnwh-dock-panel">
        <span class="e-bnwh-dock-brand" title="Bangumi 条目助手">
          <span class="e-bnwh-dock-dot" aria-hidden="true"></span>
          <span class="e-bnwh-dock-brand-text">Wiki</span>
        </span>
        <div class="e-bnwh-dock-actions">
          <button type="button" class="e-bnwh-dock-btn e-bnwh-dock-btn-primary e-wiki-new-subject">${labels.create}</button>
          <button type="button" class="e-bnwh-dock-btn e-wiki-new-subject">${labels.createWithCheck}</button>
          ${exportBtnHtml}
        </div>
        <span class="e-bnwh-dock-divider" aria-hidden="true"></span>
        <button type="button" class="e-bnwh-dock-collapse" aria-label="收起条目助手" title="收起">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
      </div>
      <button type="button" class="e-bnwh-dock-pill" aria-label="展开条目助手" title="展开 Bangumi 条目助手" aria-expanded="false">
        <span class="e-bnwh-dock-dot" aria-hidden="true"></span>
        <span>Wiki</span>
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M4 10l4-4 4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </button>
    </div>
  `);

  const styleEl = document.createElement('style');
  styleEl.textContent = floatingControlsStyle;
  shadow.append(styleEl, root);

  const panel = root.querySelector<HTMLDivElement>('.e-bnwh-dock-panel')!;
  const pill = root.querySelector<HTMLButtonElement>('.e-bnwh-dock-pill')!;
  const collapseBtn = root.querySelector<HTMLButtonElement>('.e-bnwh-dock-collapse')!;
  const actionButtons = root.querySelectorAll<HTMLButtonElement>(
    '.e-bnwh-dock-actions .e-wiki-new-subject'
  );
  bindCreateButtons(actionButtons[0], actionButtons[1], options.onCreate, labels);

  const exportBtn = root.querySelector<HTMLButtonElement>('.e-wiki-export-json');
  if (exportBtn && options.onExport) {
    registerExportButton(exportBtn);
    bindExportButton(exportBtn, options.onExport);
  }

  let collapsed = readFloatingCollapsedState();
  const applyCollapsed = (next: boolean) => {
    collapsed = next;
    panel.hidden = collapsed;
    pill.hidden = !collapsed;
    pill.setAttribute('aria-expanded', String(!collapsed));
  };
  applyCollapsed(collapsed);

  const setCollapsed = (next: boolean) => {
    applyCollapsed(next);
    writeFloatingCollapsedState(next);
  };

  collapseBtn.addEventListener('click', () => setCollapsed(true));
  pill.addEventListener('click', () => setCollapsed(false));

  document.body.appendChild(host);

  return {
    host,
    setVisible(visible: boolean) {
      host.hidden = !visible;
    },
    setCollapsed,
    isCollapsed: () => collapsed,
    destroy() {
      if (exportBtn) {
        trackedExportButtons.delete(exportBtn);
      }
      host.remove();
    },
  };
}

/**
 * 插入新建角色控制的按钮
 * @param $t 父节点
 * @param cb 返回 Promise 的回调
 */
export function insertControlBtnChara($t: Element, cb: CharacterControlHandler) {
  if (!$t) return;
  const $div = document.createElement('div');
  const $s = document.createElement('a');
  $s.classList.add('e-wiki-new-character');
  // $s.setAttribute('target', '_blank')
  $s.innerHTML = '添加新虚拟角色';
  $div.appendChild($s);
  $t.insertAdjacentElement('afterend', $div);
  $s.addEventListener('click', async (e) => {
    await cb(e);
  });
  return $div;
}

export function addCharaUI(
  $t: Element,
  names: string[],
  cb: CharacterSelectionHandler
) {
  if (!$t) return;
  if (!names.length) {
    console.warn('没有虚拟角色可用');
    return;
  }
  // @TODO 增加全部
  // <option value="all">全部</option>
  const btn = `<a class="e-wiki-new-character">添加新虚拟角色</a>`;
  const $div = htmlToElement<HTMLDivElement>(`
  <div class="e-bnwh-add-chara-wrap">
  ${btn}
<select class="e-bnwh-select">
${names.map((n) => `<option value="${n}">${n}</option>`)}
</select>
  </div>
  `);
  $t.insertAdjacentElement('afterend', $div);
  const $button = $div.querySelector<HTMLAnchorElement>('.e-wiki-new-character');
  const $sel = $div.querySelector<HTMLSelectElement>('.e-bnwh-select');
  if (!$button || !$sel) {
    return $div;
  }
  $button.addEventListener('click', async (e) => {
    await cb(e, $sel.value);
  });
  return $div;
}
