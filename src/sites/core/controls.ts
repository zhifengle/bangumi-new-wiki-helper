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
let preferFloatingControls = false;
const trackedExportButtons = new Set<HTMLElement>();

export function setPreferFloatingControls(enabled: boolean) {
  preferFloatingControls = enabled;
}

export function shouldUseFloatingControls(
  controlMount?: 'inline' | 'floating'
): boolean {
  return (
    preferFloatingControls ||
    controlMount === 'floating' ||
    Boolean(document.getElementById('__nuxt'))
  );
}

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

export type FloatingCharacterItem = {
  label: string;
};

export type FloatingCharacterSectionOptions = {
  siteKey: string;
  items: FloatingCharacterItem[];
  onAdd: (index: number) => Promise<void>;
  onLocate?: (index: number) => void;
  onExport?: (index: number) => Promise<void>;
};

export type FloatingCharacterSection = FloatingControlDock & {
  getSelectedIndex: () => number;
};

type PrimarySlotState = {
  key: string;
  visible: boolean;
  exportBtn?: HTMLElement;
};

type CharacterSlotState = {
  key: string;
  visible: boolean;
  exportBtn?: HTMLElement;
  select: HTMLSelectElement;
};

type SharedFloatingDockController = {
  host: HTMLDivElement;
  actionsEl: HTMLDivElement;
  dividerEl: HTMLSpanElement;
  characterRowEl: HTMLDivElement;
  panel: HTMLDivElement;
  pill: HTMLButtonElement;
  primarySlot: PrimarySlotState | null;
  characterSlot: CharacterSlotState | null;
  isCollapsed: () => boolean;
  setCollapsed: (next: boolean) => void;
  syncLayout: () => void;
  destroyIfEmpty: () => void;
  destroyForce: () => void;
};

let sharedDock: SharedFloatingDockController | null = null;

function ensureSharedFloatingDock(): SharedFloatingDockController {
  if (sharedDock) {
    if (!sharedDock.host.isConnected && document.body) {
      document.body.appendChild(sharedDock.host);
    }
    return sharedDock;
  }

  const host = document.createElement('div');
  host.className = FLOATING_HOST_CLASS;

  const shadow = host.attachShadow({ mode: 'open' });
  const root = htmlToElement<HTMLDivElement>(`
    <div class="e-bnwh-dock" role="region" aria-label="Bangumi 条目助手">
      <div class="e-bnwh-dock-panel">
        <div class="e-bnwh-dock-row e-bnwh-dock-row-primary">
          <span class="e-bnwh-dock-brand" title="Bangumi 条目助手">
            <span class="e-bnwh-dock-dot" aria-hidden="true"></span>
            <span class="e-bnwh-dock-brand-text">Wiki</span>
          </span>
          <div class="e-bnwh-dock-actions"></div>
          <span class="e-bnwh-dock-divider" aria-hidden="true"></span>
          <button type="button" class="e-bnwh-dock-collapse" aria-label="收起条目助手" title="收起">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </button>
        </div>
        <div class="e-bnwh-dock-row e-bnwh-dock-row-character" hidden></div>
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
  const actionsEl = root.querySelector<HTMLDivElement>('.e-bnwh-dock-actions')!;
  const dividerEl = root.querySelector<HTMLSpanElement>('.e-bnwh-dock-divider')!;
  const characterRowEl = root.querySelector<HTMLDivElement>(
    '.e-bnwh-dock-row-character'
  )!;
  const collapseBtn = root.querySelector<HTMLButtonElement>(
    '.e-bnwh-dock-collapse'
  )!;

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

  const controller: SharedFloatingDockController = {
    host,
    actionsEl,
    dividerEl,
    characterRowEl,
    panel,
    pill,
    primarySlot: null,
    characterSlot: null,
    isCollapsed: () => collapsed,
    setCollapsed,
    syncLayout() {
      const primaryVisible = Boolean(controller.primarySlot?.visible);
      const characterVisible = Boolean(controller.characterSlot?.visible);
      actionsEl.hidden = !primaryVisible;
      dividerEl.hidden = !primaryVisible;
      characterRowEl.hidden = !characterVisible;
      host.hidden = !(primaryVisible || characterVisible);
    },
    destroyIfEmpty() {
      if (!controller.primarySlot && !controller.characterSlot) {
        controller.destroyForce();
      } else {
        controller.syncLayout();
      }
    },
    destroyForce() {
      if (controller.primarySlot?.exportBtn) {
        trackedExportButtons.delete(controller.primarySlot.exportBtn);
      }
      if (controller.characterSlot?.exportBtn) {
        trackedExportButtons.delete(controller.characterSlot.exportBtn);
      }
      controller.primarySlot = null;
      controller.characterSlot = null;
      host.remove();
      if (sharedDock === controller) {
        sharedDock = null;
      }
    },
  };

  document.body.appendChild(host);
  sharedDock = controller;
  return controller;
}

export function clearFloatingControlDock() {
  sharedDock?.destroyForce();
}

/**
 * 在 document.body 右下角挂载脱离站点框架 DOM 的可收起悬浮操作条（页面级单例 Shadow DOM）
 */
export function mountFloatingControlDock(options: {
  siteKey: string;
  onCreate: SubjectControlHandler;
  onExport?: ExportControlHandler;
  labels?: ControlButtonLabels;
}): FloatingControlDock {
  const labels = options.labels ?? DEFAULT_CONTROL_LABELS;
  const controller = ensureSharedFloatingDock();
  if (controller.primarySlot?.exportBtn) {
    trackedExportButtons.delete(controller.primarySlot.exportBtn);
  }
  controller.host.dataset.bnwhSite = options.siteKey;
  controller.actionsEl.replaceChildren();

  const createBtn = document.createElement('button');
  createBtn.type = 'button';
  createBtn.className = 'e-bnwh-dock-btn e-bnwh-dock-btn-primary e-wiki-new-subject';
  createBtn.textContent = labels.create;

  const duplicateBtn = document.createElement('button');
  duplicateBtn.type = 'button';
  duplicateBtn.className = 'e-bnwh-dock-btn e-wiki-new-subject';
  duplicateBtn.textContent = labels.createWithCheck;

  controller.actionsEl.append(createBtn, duplicateBtn);
  bindCreateButtons(createBtn, duplicateBtn, options.onCreate, labels);

  let exportBtn: HTMLButtonElement | undefined;
  if (options.onExport) {
    exportBtn = document.createElement('button');
    exportBtn.type = 'button';
    exportBtn.className =
      'e-bnwh-dock-btn e-bnwh-dock-btn-ghost e-wiki-new-subject e-wiki-export-json';
    exportBtn.textContent = EXPORT_LABEL;
    registerExportButton(exportBtn);
    bindExportButton(exportBtn, options.onExport);
    controller.actionsEl.appendChild(exportBtn);
  }

  const slot: PrimarySlotState = {
    key: options.siteKey,
    visible: true,
    exportBtn,
  };
  controller.primarySlot = slot;
  controller.syncLayout();

  return {
    host: controller.host,
    setVisible(visible: boolean) {
      if (controller.primarySlot === slot) {
        slot.visible = visible;
        controller.syncLayout();
      }
    },
    setCollapsed: controller.setCollapsed,
    isCollapsed: controller.isCollapsed,
    destroy() {
      if (slot.exportBtn) {
        trackedExportButtons.delete(slot.exportBtn);
      }
      if (controller.primarySlot === slot) {
        controller.primarySlot = null;
        controller.actionsEl.replaceChildren();
        controller.destroyIfEmpty();
      }
    },
  };
}

/**
 * 在页面级单例悬浮操作条中挂载角色选择与定位二级行
 */
export function mountFloatingCharacterSection(
  options: FloatingCharacterSectionOptions
): FloatingCharacterSection {
  const controller = ensureSharedFloatingDock();
  if (controller.characterSlot?.exportBtn) {
    trackedExportButtons.delete(controller.characterSlot.exportBtn);
  }
  if (!controller.host.dataset.bnwhSite) {
    controller.host.dataset.bnwhSite = options.siteKey;
  }
  controller.characterRowEl.replaceChildren();

  const labelEl = document.createElement('span');
  labelEl.className = 'e-bnwh-dock-section-label';
  labelEl.textContent = '角色';

  const selectEl = document.createElement('select');
  selectEl.className = 'e-bnwh-dock-select e-bnwh-select';
  selectEl.setAttribute('aria-label', '选择角色');
  options.items.forEach((item, index) => {
    const opt = document.createElement('option');
    opt.value = String(index);
    opt.textContent = item.label;
    selectEl.appendChild(opt);
  });

  const getSelectedIndex = () => {
    const parsed = Number(selectEl.value);
    return Number.isInteger(parsed) && parsed >= 0 ? parsed : 0;
  };

  controller.characterRowEl.append(labelEl, selectEl);

  if (options.onLocate) {
    selectEl.addEventListener('change', () => {
      options.onLocate!(getSelectedIndex());
    });
    const locateBtn = htmlToElement<HTMLButtonElement>(`
      <button type="button" class="e-bnwh-dock-icon-btn e-bnwh-dock-locate" aria-label="定位到当前角色" title="定位到当前角色">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle cx="8" cy="8" r="4.5" stroke="currentColor" stroke-width="1.5"/>
          <circle cx="8" cy="8" r="1.4" fill="currentColor"/>
          <path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      </button>
    `);
    locateBtn.addEventListener('click', () => {
      options.onLocate!(getSelectedIndex());
    });
    controller.characterRowEl.appendChild(locateBtn);
  }

  const addBtn = document.createElement('button');
  addBtn.type = 'button';
  addBtn.className = 'e-bnwh-dock-btn e-bnwh-dock-btn-primary e-wiki-new-character';
  addBtn.textContent = '添加角色';
  addBtn.addEventListener('click', async () => {
    await options.onAdd(getSelectedIndex());
  });
  controller.characterRowEl.appendChild(addBtn);

  let exportBtn: HTMLButtonElement | undefined;
  if (options.onExport) {
    exportBtn = document.createElement('button');
    exportBtn.type = 'button';
    exportBtn.className =
      'e-bnwh-dock-btn e-bnwh-dock-btn-ghost e-wiki-new-character e-wiki-export-json';
    exportBtn.textContent = EXPORT_LABEL;
    registerExportButton(exportBtn);
    bindExportButton(exportBtn, async () => {
      await options.onExport!(getSelectedIndex());
    });
    controller.characterRowEl.appendChild(exportBtn);
  }

  const slot: CharacterSlotState = {
    key: options.siteKey,
    visible: options.items.length > 0,
    exportBtn,
    select: selectEl,
  };
  controller.characterSlot = slot;
  controller.syncLayout();

  return {
    host: controller.host,
    getSelectedIndex,
    setVisible(visible: boolean) {
      if (controller.characterSlot === slot) {
        slot.visible = visible;
        controller.syncLayout();
      }
    },
    setCollapsed: controller.setCollapsed,
    isCollapsed: controller.isCollapsed,
    destroy() {
      if (slot.exportBtn) {
        trackedExportButtons.delete(slot.exportBtn);
      }
      if (controller.characterSlot === slot) {
        controller.characterSlot = null;
        controller.characterRowEl.replaceChildren();
        controller.destroyIfEmpty();
      }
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
