// @vitest-environment jsdom
import {
  clearFloatingControlDock,
  setExportButtonsVisible,
  setPreferFloatingControls,
} from '../sites/core/controls';
import { vi } from 'vitest';
import { dmmSubject } from '../sites/dmm/subject';
import { getchuSubject } from '../sites/getchu/subject';
import { clearCharacterMounts, initSourceCharacter } from './character';
import { clearSubjectMounts, initSourceSubject } from './subject';
import { SourceRuntimeAdapter } from './runtime';

async function flushAsyncEvents() {
  await Promise.resolve();
  await Promise.resolve();
  await new Promise((resolve) => setTimeout(resolve, 0));
}

function createRuntime(): SourceRuntimeAdapter {
  return {
    fetchHtml: vi.fn().mockResolvedValue(''),
    hydrateSubjectCover: vi.fn().mockResolvedValue(undefined),
    hydrateCharacterCover: vi.fn().mockResolvedValue(undefined),
    submitSubjectCreation: vi.fn().mockResolvedValue(undefined),
    submitCharacterCreation: vi.fn().mockResolvedValue(undefined),
    submitPersonCreation: vi.fn().mockResolvedValue(undefined),
  };
}

function readExportedJson() {
  const root = document.querySelector<HTMLElement>('.e-bnwh-debug-host')!
    .shadowRoot!;
  return JSON.parse(
    root.querySelector<HTMLTextAreaElement>('textarea.e-bnwh-debug-json')!.value
  );
}

function mountDmmCharacterPage() {
  document.body.innerHTML = `
    <div class="productTitle">
      <h1 class="productTitle__item productTitle__item--headline">DMM Title</h1>
    </div>
    <div id="detailGuide" class="detailGuide">
      <div class="detailGuide__content">
        <p class="detailGuide__capt">キャラクター</p>
        <div class="detailGuide__sect">
          <div class="detailGuide__box-chr">
            <img alt="Alice" />
            <div class="detailGuide__box-date">
              <p>
                <span class="detailGuide__bold detailGuide__color02">
                  明朗快活なバイト学生
                </span>
                <br>
                <span class="detailGuide__tx16 detailGuide__bold detailGuide__lin-hgt">
                  Alice（ありす）
                </span>
                &emsp;CV：测试声优
              </p>
              <p>第一段简介<br>第二段简介</p>
              <p class="detailGuide__tx14 detailGuide__bold">「角色台词」</p>
            </div>
          </div>
          <div class="detailGuide__box-chr">
            <img alt="Bob" />
            <div class="detailGuide__box-date">
              <p>
                <span class="detailGuide__bold detailGuide__color02">
                  社会の荒波に揉まれた悲しき青年
                </span>
                <br>
                <span class="detailGuide__tx16 detailGuide__bold detailGuide__lin-hgt">
                  Bob（ぼぶ）※名前変更あり。
                </span>
              </p>
              <p>第三段简介<br>第四段简介</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
  for (const $p of Array.from(document.querySelectorAll<HTMLElement>('.detailGuide__box-date p'))) {
    Object.defineProperty($p, 'innerText', {
      configurable: true,
      value: ($p.textContent || '').replace(/\s+/g, ' ').trim(),
    });
  }
}

describe('initSourceCharacter', () => {
  beforeEach(() => {
    setExportButtonsVisible(false);
    document.body.innerHTML = `
      <div class="genretab current"><a>ゲーム</a></div>
      <div id="wrapper">
        <div class="tabletitle">角色</div>
        <div class="character-section">
          <table>
            <tr>
              <td></td>
              <td class="chara-text">
                <dl>
                  <dt><h4 class="chara-name">新角色（しんきゃら） CV：测试声优</h4></dt>
                  <dd>
                    <span style="font-weight: bold;">身長：160cm</span>
                    开朗活泼的女主角
                  </dd>
                </dl>
              </td>
            </tr>
            <tr>
              <td></td>
              <td class="chara-text">
                <dl>
                  <dt><h2 class="chara-name">旧角色（ふるきゃら） CV：旧声优</h2></dt>
                  <dd>
                    沉着冷静的前辈
                  </dd>
                </dl>
              </td>
            </tr>
          </table>
        </div>
      </div>
    `;
    vi.clearAllMocks();
  });

  afterEach(() => {
    clearSubjectMounts();
    clearCharacterMounts();
    clearFloatingControlDock();
    setPreferFloatingControls(false);
    vi.restoreAllMocks();
  });

  test('uses inline controls for getchu characters and submits parsed data', async () => {
    const runtime: SourceRuntimeAdapter = {
      fetchHtml: vi.fn().mockResolvedValue(''),
      hydrateSubjectCover: vi.fn().mockResolvedValue(undefined),
      hydrateCharacterCover: vi.fn().mockResolvedValue(undefined),
      submitSubjectCreation: vi.fn().mockResolvedValue(undefined),
      submitCharacterCreation: vi.fn().mockResolvedValue(undefined),
      submitPersonCreation: vi.fn().mockResolvedValue(undefined),
    };

    await initSourceCharacter(getchuSubject, runtime);
    expect(runtime.fetchHtml).not.toHaveBeenCalled();

    const buttons = document.querySelectorAll<HTMLElement>('.e-wiki-new-character');
    expect(buttons).toHaveLength(2);

    buttons[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flushAsyncEvents();

    expect(runtime.hydrateCharacterCover).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({
          name: '姓名',
          value: '新角色',
          category: 'crt_name',
        }),
      ])
    );
    expect(runtime.submitCharacterCreation).toHaveBeenCalledWith({
      siteConfig: getchuSubject,
      charaData: expect.objectContaining({
        type: getchuSubject.type,
        infos: expect.arrayContaining([
          expect.objectContaining({
            name: '姓名',
            value: '新角色',
            category: 'crt_name',
          }),
          expect.objectContaining({
            name: 'CV',
            value: '测试声优',
          }),
          expect.objectContaining({
            name: '人物简介',
            value: '开朗活泼的女主角',
            category: 'crt_summary',
          }),
        ]),
      }),
    });
  });

  test('extracts characters from the current DMM detail page without iframe', async () => {
    mountDmmCharacterPage();
    const runtime = createRuntime();

    await initSourceCharacter(dmmSubject, runtime);

    expect(runtime.fetchHtml).not.toHaveBeenCalled();

    const wrap = document.querySelector('.e-bnwh-add-chara-wrap');
    const select = wrap?.querySelector<HTMLSelectElement>('.e-bnwh-select');
    const characterHeader = document.querySelector('.detailGuide__capt');
    expect(wrap).not.toBeNull();
    expect(wrap?.previousElementSibling).toBe(characterHeader);
    expect(Array.from(select?.options ?? []).map((option) => option.value)).toEqual([
      'Alice',
      'Bob',
    ]);

    expect(select).not.toBeNull();
    select!.value = 'Alice';
    wrap?.querySelector<HTMLElement>('.e-wiki-new-character')?.click();
    await vi.waitFor(() => {
      expect(runtime.submitCharacterCreation).toHaveBeenCalledTimes(1);
    });

    expect(runtime.submitCharacterCreation).toHaveBeenCalledWith({
      siteConfig: dmmSubject,
      charaData: expect.objectContaining({
        type: dmmSubject.type,
        infos: expect.arrayContaining([
          expect.objectContaining({
            name: '姓名',
            value: 'Alice',
            category: 'crt_name',
          }),
          expect.objectContaining({
            name: '纯假名',
            value: 'ありす',
          }),
          expect.objectContaining({
            name: 'CV',
            value: '测试声优',
          }),
          expect.objectContaining({
            name: '人物简介',
            value: expect.stringContaining('第一段简介'),
            category: 'crt_summary',
          }),
        ]),
      }),
    });
  });

  test('exports an inline getchu character as JSON without submitting it', async () => {
    setExportButtonsVisible(true);
    const runtime = createRuntime();

    await initSourceCharacter(getchuSubject, runtime);
    const exportButtons = document.querySelectorAll<HTMLElement>('.e-wiki-export-json');
    expect(exportButtons).toHaveLength(2);

    exportButtons[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flushAsyncEvents();

    const exported = readExportedJson();
    expect(exported).toMatchObject({
      format: 'bnwh-export/1',
      kind: 'character',
      site: getchuSubject.key,
      sourceUrl: location.href,
    });
    expect(exported.data.type).toBe(getchuSubject.type);
    expect(exported.data.infos).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: '姓名',
          value: '旧角色',
          category: 'crt_name',
        }),
      ])
    );
    expect(runtime.hydrateCharacterCover).toHaveBeenCalledTimes(1);
    expect(runtime.submitCharacterCreation).not.toHaveBeenCalled();
  });

  test('exports the selected DMM character as JSON', async () => {
    setExportButtonsVisible(true);
    mountDmmCharacterPage();
    const runtime = createRuntime();

    await initSourceCharacter(dmmSubject, runtime);
    const wrap = document.querySelector('.e-bnwh-add-chara-wrap')!;
    wrap.querySelector<HTMLSelectElement>('.e-bnwh-select')!.value = 'Bob';
    wrap.querySelector<HTMLElement>('.e-wiki-export-json')!.click();
    await vi.waitFor(() => {
      expect(
        document.querySelector<HTMLElement>('.e-bnwh-debug-host')?.shadowRoot
          ?.querySelector<HTMLTextAreaElement>('textarea.e-bnwh-debug-json')
      ).toBeTruthy();
    });

    const exported = readExportedJson();
    expect(exported.kind).toBe('character');
    expect(exported.site).toBe(dmmSubject.key);
    expect(exported.data.infos).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: '姓名',
          value: 'Bob',
          category: 'crt_name',
        }),
      ])
    );
    expect(runtime.submitCharacterCreation).not.toHaveBeenCalled();
  });

  test('uses shared floating dock on getchu when enabled and scrolls to selected character', async () => {
    setPreferFloatingControls(true);
    setExportButtonsVisible(true);
    const titleEl = document.createElement('h1');
    titleEl.id = 'soft-title';
    titleEl.textContent = 'Demo Game';
    document.body.prepend(titleEl);

    const scrollSpy = vi.fn();
    for (const tr of Array.from(document.querySelectorAll('tr'))) {
      Object.defineProperty(tr, 'scrollIntoView', {
        configurable: true,
        value: scrollSpy,
      });
    }

    const runtime = createRuntime();
    await initSourceSubject(getchuSubject, runtime);
    await initSourceCharacter(getchuSubject, runtime);

    // No inline character buttons injected into the page table
    expect(document.querySelectorAll('.e-wiki-new-character')).toHaveLength(0);
    // Single floating dock shared by subject + character
    const hosts = document.querySelectorAll<HTMLElement>('.e-bnwh-floating-host');
    expect(hosts).toHaveLength(1);
    const shadow = hosts[0].shadowRoot!;
    expect(shadow.querySelectorAll('.e-bnwh-dock-actions .e-wiki-new-subject')).toHaveLength(3);

    const select = shadow.querySelector<HTMLSelectElement>('.e-bnwh-dock-select')!;
    expect(Array.from(select.options, (o) => o.textContent)).toEqual([
      '新角色',
      '旧角色',
    ]);
    // Does not auto-scroll on initial load
    expect(scrollSpy).not.toHaveBeenCalled();

    select.value = '1';
    select.dispatchEvent(new Event('change'));
    const rows = document.querySelectorAll('tr');
    expect(scrollSpy).toHaveBeenCalledTimes(1);
    expect(scrollSpy.mock.instances[0]).toBe(rows[1]);
    expect(scrollSpy).toHaveBeenCalledWith({
      behavior: 'smooth',
      block: 'center',
    });

    shadow.querySelector<HTMLButtonElement>('.e-bnwh-dock-locate')!.click();
    expect(scrollSpy).toHaveBeenCalledTimes(2);

    shadow
      .querySelector<HTMLButtonElement>('.e-bnwh-dock-row-character .e-wiki-new-character')!
      .click();
    await flushAsyncEvents();
    expect(runtime.submitCharacterCreation).toHaveBeenCalledWith(
      expect.objectContaining({
        siteConfig: getchuSubject,
        charaData: expect.objectContaining({
          infos: expect.arrayContaining([
            expect.objectContaining({ name: '姓名', value: '旧角色' }),
          ]),
        }),
      })
    );

    shadow
      .querySelector<HTMLButtonElement>('.e-bnwh-dock-row-character .e-wiki-export-json')!
      .click();
    await flushAsyncEvents();
    const exported = readExportedJson();
    expect(exported.kind).toBe('character');
    expect(exported.data.infos).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: '姓名', value: '旧角色' }),
      ])
    );
  });
});
