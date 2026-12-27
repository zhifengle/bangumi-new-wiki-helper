// @vitest-environment jsdom
import { vi } from 'vitest';
import {
  addCharaUI,
  appendExportBtn,
  clearFloatingControlDock,
  insertControlBtn,
  insertControlBtnChara,
  mountFloatingCharacterSection,
  mountFloatingControlDock,
  setExportButtonsVisible,
  setPreferFloatingControls,
} from './controls';

async function flushAsyncEvents() {
  await Promise.resolve();
  await Promise.resolve();
}

describe('core controls helpers', () => {
  const globalAny = globalThis as Record<string, unknown>;
  const gmStore = new Map<string, unknown>();

  beforeEach(() => {
    document.body.innerHTML = '<div id="anchor"></div>';
    gmStore.clear();
    globalAny.GM_getValue = vi.fn((key: string) => gmStore.get(key));
    globalAny.GM_setValue = vi.fn((key: string, value: unknown) => {
      gmStore.set(key, value);
    });
    setExportButtonsVisible(false);
    vi.clearAllMocks();
  });

  afterEach(() => {
    clearFloatingControlDock();
    setPreferFloatingControls(false);
    delete globalAny.GM_getValue;
    delete globalAny.GM_setValue;
  });

  test('insertControlBtn wires subject creation and duplicate-check buttons', async () => {
    const handler = vi.fn().mockResolvedValue(undefined);
    const anchor = document.querySelector('#anchor')!;

    insertControlBtn(anchor, handler);

    const buttons = document.querySelectorAll<HTMLElement>('.e-wiki-new-subject');
    buttons[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flushAsyncEvents();
    buttons[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flushAsyncEvents();

    expect(handler).toHaveBeenNthCalledWith(1, expect.any(MouseEvent));
    expect(handler).toHaveBeenNthCalledWith(2, expect.any(MouseEvent), true);
    expect(buttons[1].innerHTML).toBe('新建并查重');
  });

  test('insertControlBtn keeps notmatched text when duplicate search fails', async () => {
    const handler = vi.fn().mockRejectedValue('notmatched');
    const anchor = document.querySelector('#anchor')!;

    insertControlBtn(anchor, handler);
    const duplicateButton = document.querySelectorAll<HTMLElement>(
      '.e-wiki-new-subject'
    )[1];

    duplicateButton.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flushAsyncEvents();

    expect(duplicateButton.innerHTML).toBe('未查到条目');
  });

  test('insertControlBtn accepts custom labels and keeps the duplicate-check guard working', async () => {
    const handler = vi.fn().mockResolvedValue(undefined);
    const anchor = document.querySelector('#anchor')!;

    insertControlBtn(anchor, handler, {
      create: '新建人物',
      createWithCheck: '新建人物并查重',
    });

    const buttons = document.querySelectorAll<HTMLElement>('.e-wiki-new-subject');
    expect(buttons[0].innerHTML).toBe('新建人物');
    expect(buttons[1].innerHTML).toBe('新建人物并查重');

    buttons[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flushAsyncEvents();

    expect(handler).toHaveBeenCalledWith(expect.any(MouseEvent), true);
    expect(buttons[1].innerHTML).toBe('新建人物并查重');
  });

  test('insertControlBtnChara wires the character button click handler', async () => {
    const handler = vi.fn().mockResolvedValue(undefined);
    const anchor = document.querySelector('#anchor')!;

    insertControlBtnChara(anchor, handler);
    document
      .querySelector<HTMLElement>('.e-wiki-new-character')
      ?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flushAsyncEvents();

    expect(handler).toHaveBeenCalledWith(expect.any(MouseEvent));
  });

  test('addCharaUI submits the selected character name', async () => {
    const handler = vi.fn().mockResolvedValue(undefined);
    const anchor = document.querySelector('#anchor')!;

    addCharaUI(anchor, ['Alice', 'Bob'], handler);

    const select = document.querySelector<HTMLSelectElement>('.e-bnwh-select')!;
    select.value = 'Bob';
    document
      .querySelector<HTMLElement>('.e-wiki-new-character')
      ?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flushAsyncEvents();

    expect(handler).toHaveBeenCalledWith(expect.any(MouseEvent), 'Bob');
  });

  test('insertControlBtn returns the container so more controls can be appended', () => {
    const anchor = document.querySelector('#anchor')!;

    const container = insertControlBtn(
      anchor,
      vi.fn().mockResolvedValue(undefined)
    );

    expect(container).toBe(anchor.nextElementSibling);
  });

  test('insertControlBtnChara and addCharaUI return their containers', () => {
    const anchor = document.querySelector('#anchor')!;

    const charaContainer = insertControlBtnChara(
      anchor,
      vi.fn().mockResolvedValue(undefined)
    );
    expect(charaContainer).toBe(anchor.nextElementSibling);
    expect(charaContainer?.querySelector('.e-wiki-new-character')).not.toBeNull();

    const uiContainer = addCharaUI(
      anchor,
      ['Alice'],
      vi.fn().mockResolvedValue(undefined)
    );
    expect(uiContainer).toBe(anchor.nextElementSibling);
    expect(uiContainer?.classList.contains('e-bnwh-add-chara-wrap')).toBe(true);
  });

  test('appendExportBtn adds an export control that runs its handler', async () => {
    let finish: () => void = () => undefined;
    const handler = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        })
    );
    const anchor = document.querySelector('#anchor')!;
    const container = insertControlBtn(
      anchor,
      vi.fn().mockResolvedValue(undefined)
    )!;

    appendExportBtn(container, handler);

    const exportButton = container.querySelector<HTMLElement>('.e-wiki-export-json')!;
    expect(exportButton.textContent).toBe('调试数据');
    expect(exportButton.classList.contains('e-wiki-new-subject')).toBe(true);
    expect(exportButton.hidden).toBe(true);
    exportButton.click();
    expect(handler).not.toHaveBeenCalled();

    setExportButtonsVisible(true);
    expect(exportButton.hidden).toBe(false);
    exportButton.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flushAsyncEvents();
    expect(handler).toHaveBeenCalledTimes(1);
    expect(exportButton.textContent).toBe('提取中...');

    finish();
    await flushAsyncEvents();
    expect(exportButton.textContent).toBe('调试数据');
    setExportButtonsVisible(false);
    expect(exportButton.hidden).toBe(true);
  });

  test('appendExportBtn restores its label when the handler fails', async () => {
    setExportButtonsVisible(true);
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    const handler = vi.fn().mockRejectedValue(new Error('boom'));
    const anchor = document.querySelector('#anchor')!;
    const container = insertControlBtn(
      anchor,
      vi.fn().mockResolvedValue(undefined)
    )!;

    appendExportBtn(container, handler);
    const exportButton = container.querySelector<HTMLElement>('.e-wiki-export-json')!;
    exportButton.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flushAsyncEvents();

    expect(exportButton.textContent).toBe('调试数据');
    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });

  test('mountFloatingControlDock renders expanded by default under body and wires actions', async () => {
    const onCreate = vi.fn().mockResolvedValue(undefined);
    const onExport = vi.fn().mockResolvedValue(undefined);
    const dock = mountFloatingControlDock({
      siteKey: 'dlsite_game',
      onCreate,
      onExport,
    });

    try {
      expect(dock.host.parentElement).toBe(document.body);
      expect(dock.isCollapsed()).toBe(false);
      const shadow = dock.host.shadowRoot!;
      const panel = shadow.querySelector<HTMLElement>('.e-bnwh-dock-panel')!;
      const pill = shadow.querySelector<HTMLElement>('.e-bnwh-dock-pill')!;
      expect(panel.hidden).toBe(false);
      expect(pill.hidden).toBe(true);

      const buttons = shadow.querySelectorAll<HTMLButtonElement>(
        '.e-bnwh-dock-actions .e-wiki-new-subject'
      );
      expect(buttons).toHaveLength(3);
      buttons[0].click();
      await flushAsyncEvents();
      buttons[1].click();
      await flushAsyncEvents();
      expect(onCreate).toHaveBeenNthCalledWith(1, expect.any(MouseEvent));
      expect(onCreate).toHaveBeenNthCalledWith(2, expect.any(MouseEvent), true);

      const exportBtn = shadow.querySelector<HTMLButtonElement>('.e-wiki-export-json')!;
      expect(exportBtn.hidden).toBe(true);
      setExportButtonsVisible(true);
      expect(exportBtn.hidden).toBe(false);
      exportBtn.click();
      await flushAsyncEvents();
      expect(onExport).toHaveBeenCalledTimes(1);
      setExportButtonsVisible(false);
      expect(exportBtn.hidden).toBe(true);
    } finally {
      dock.destroy();
    }
  });

  test('mountFloatingControlDock persists collapsed state and handles notmatched guard', async () => {
    const onCreate = vi.fn().mockRejectedValue('notmatched');
    const firstDock = mountFloatingControlDock({
      siteKey: 'dlsite_game',
      onCreate,
    });

    const firstShadow = firstDock.host.shadowRoot!;
    const duplicateBtn = firstShadow.querySelectorAll<HTMLButtonElement>(
      '.e-bnwh-dock-actions .e-wiki-new-subject'
    )[1];
    duplicateBtn.click();
    await flushAsyncEvents();
    expect(duplicateBtn.innerHTML).toBe('未查到条目');

    firstShadow.querySelector<HTMLButtonElement>('.e-bnwh-dock-collapse')!.click();
    expect(firstDock.isCollapsed()).toBe(true);
    expect(firstShadow.querySelector<HTMLElement>('.e-bnwh-dock-panel')!.hidden).toBe(true);
    expect(firstShadow.querySelector<HTMLElement>('.e-bnwh-dock-pill')!.hidden).toBe(false);
    firstDock.destroy();

    const secondDock = mountFloatingControlDock({
      siteKey: 'dlsite_game',
      onCreate: vi.fn().mockResolvedValue(undefined),
    });
    try {
      expect(secondDock.isCollapsed()).toBe(true);
      const secondShadow = secondDock.host.shadowRoot!;
      const pill = secondShadow.querySelector<HTMLButtonElement>('.e-bnwh-dock-pill')!;
      expect(pill.hidden).toBe(false);
      pill.click();
      expect(secondDock.isCollapsed()).toBe(false);
      expect(secondShadow.querySelector<HTMLElement>('.e-bnwh-dock-panel')!.hidden).toBe(false);
    } finally {
      secondDock.destroy();
    }
  });

  test('primary and character sections share one singleton dock with locate and collapse', async () => {
    const onCreate = vi.fn().mockResolvedValue(undefined);
    const onExportSubject = vi.fn().mockResolvedValue(undefined);
    const onAdd = vi.fn().mockResolvedValue(undefined);
    const onLocate = vi.fn();
    const onExportChara = vi.fn().mockResolvedValue(undefined);

    const primary = mountFloatingControlDock({
      siteKey: 'getchu_game',
      onCreate,
      onExport: onExportSubject,
    });
    const chara = mountFloatingCharacterSection({
      siteKey: 'getchu_game',
      items: [{ label: 'Alice' }, { label: 'Bob' }],
      onAdd,
      onLocate,
      onExport: onExportChara,
    });

    expect(document.querySelectorAll('.e-bnwh-floating-host')).toHaveLength(1);
    expect(chara.host).toBe(primary.host);

    const shadow = primary.host.shadowRoot!;
    const select = shadow.querySelector<HTMLSelectElement>('.e-bnwh-dock-select')!;
    expect(Array.from(select.options, (o) => o.textContent)).toEqual(['Alice', 'Bob']);

    select.value = '1';
    select.dispatchEvent(new Event('change'));
    expect(onLocate).toHaveBeenLastCalledWith(1);

    shadow.querySelector<HTMLButtonElement>('.e-bnwh-dock-locate')!.click();
    expect(onLocate).toHaveBeenLastCalledWith(1);

    shadow.querySelector<HTMLButtonElement>('.e-bnwh-dock-row-character .e-wiki-new-character')!.click();
    await flushAsyncEvents();
    expect(onAdd).toHaveBeenCalledWith(1);

    setExportButtonsVisible(true);
    const exportButtons = shadow.querySelectorAll<HTMLButtonElement>('.e-wiki-export-json');
    expect(exportButtons).toHaveLength(2);
    expect(exportButtons[0].hidden).toBe(false);
    expect(exportButtons[1].hidden).toBe(false);
    exportButtons[1].click();
    await flushAsyncEvents();
    expect(onExportChara).toHaveBeenCalledWith(1);

    shadow.querySelector<HTMLButtonElement>('.e-bnwh-dock-collapse')!.click();
    expect(primary.isCollapsed()).toBe(true);
    expect(chara.isCollapsed()).toBe(true);
    expect(shadow.querySelector<HTMLElement>('.e-bnwh-dock-panel')!.hidden).toBe(true);
    expect(shadow.querySelector<HTMLElement>('.e-bnwh-dock-pill')!.hidden).toBe(false);
  });
});
