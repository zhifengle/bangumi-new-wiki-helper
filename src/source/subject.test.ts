// @vitest-environment jsdom
import {
  clearFloatingControlDock,
  setExportButtonsVisible,
  setPreferFloatingControls,
} from '../sites/core/controls';
import { vi } from 'vitest';
import { SubjectSourceDefinition, SubjectTypeId } from '../interface/wiki';
import { dmmSubject } from '../sites/dmm/subject';
import { createWikiExtractContext } from '../sites/core/context';
import { getWikiData } from '../sites/core/extract';
import { clearDebugSources } from './export';
import { clearSubjectMounts, initSourceSubject } from './subject';
import { SourceRuntimeAdapter } from './runtime';

async function flushAsyncEvents() {
  await Promise.resolve();
  await Promise.resolve();
  await new Promise((resolve) => setTimeout(resolve, 0));
}

function readDebugJson() {
  const root = document.querySelector<HTMLElement>('.e-bnwh-debug-host')!
    .shadowRoot!;
  return JSON.parse(
    root.querySelector<HTMLTextAreaElement>('textarea.e-bnwh-debug-json')!.value
  );
}

const demoSummaryLines = ['Demo Summary', 'Line One', 'Line Two'];
const demoStoryLines = [
  'This is the demo story opening.',
  'The protagonist arrives in a quiet town and meets a new cast of characters.',
  'A small incident gradually leads into the main plot.',
];
const demoDividerLine = '-'.repeat(24);

const modernDmmDetailHtml = `
  <li class="ntgnav-mainItem is-active">
    <span>有料ゲーム</span>
  </li>
  <div class="productTitle">
    <h1 class="productTitle__item productTitle__item--headline">
      Demo Adventure
    </h1>
  </div>
  <div class="productLayout__secondaryColumn">
    <div class="contentsDetailTop__table">
      <div class="contentsDetailTop__tableRow">
        <div class="contentsDetailTop__tableDataLeft">
          <p>ブランド</p>
        </div>
        <div class="contentsDetailTop__tableDataRight">
          <a>Demo Brand</a>
        </div>
      </div>
    </div>
    <div class="contentsDetailBottom__table">
      <div class="contentsDetailBottom__tableRow">
        <div class="contentsDetailBottom__tableDataLeft">
          <p>ダウンロード版配信開始日</p>
        </div>
        <div class="contentsDetailBottom__tableDataRight">
          <span>2025/01/23 00:00</span>
        </div>
      </div>
      <div class="contentsDetailBottom__tableRow">
        <div class="contentsDetailBottom__tableDataLeft">
          <p>ゲームジャンル</p>
        </div>
        <div class="contentsDetailBottom__tableDataRight">
          <p>Demo Slice-of-Life ADV</p>
        </div>
      </div>
      <div class="contentsDetailBottom__tableRow">
        <div class="contentsDetailBottom__tableDataLeft">
          <p>原画</p>
        </div>
        <div class="contentsDetailBottom__tableDataRight">
          <ul>
            <li><a>Demo Artist</a></li>
          </ul>
        </div>
      </div>
      <div class="contentsDetailBottom__tableRow">
        <div class="contentsDetailBottom__tableDataLeft">
          <p>シナリオ</p>
        </div>
        <div class="contentsDetailBottom__tableDataRight">
          <ul>
            <li><a>Demo Writer A</a></li>
            <li><a>Demo Writer B</a></li>
          </ul>
        </div>
      </div>
    </div>
  </div>
  <section class="universalSection">
    <h2 class="universalSection__headline">商品説明</h2>
    <div class="read-text-area pbe-m">
      <p class="text-overflow">Demo Summary<br>Line One<br>Line Two</p>
    </div>
  </section>
`;

describe('DMM subject page', () => {
  beforeEach(() => {
    setExportButtonsVisible(false);
    document.body.innerHTML = modernDmmDetailHtml;
    const summary = document.querySelector('.text-overflow') as HTMLElement;
    Object.defineProperty(summary, 'innerText', {
      configurable: true,
      value: demoSummaryLines.join('\n'),
    });
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('extracts subject infos from the current DMM detail layout', async () => {
    const infos = await getWikiData(
      dmmSubject,
      createWikiExtractContext(document)
    );

    expect(infos).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: '游戏名',
          value: 'Demo Adventure',
          category: 'subject_title',
        }),
        expect.objectContaining({
          name: '开发',
          value: 'Demo Brand',
        }),
        expect.objectContaining({
          name: '发行日期',
          value: '2025-01-23',
          category: 'date',
        }),
        expect.objectContaining({
          name: '游戏类型',
          value: 'Demo Slice-of-Life ADV',
        }),
        expect.objectContaining({
          name: '原画',
          value: 'Demo Artist',
        }),
        expect.objectContaining({
          name: '剧本',
          value: expect.stringContaining('Demo Writer A'),
        }),
        expect.objectContaining({
          name: '游戏简介',
          value: demoSummaryLines.join('\n'),
          category: 'subject_summary',
        }),
      ])
    );
  });

  test('strips leading patch notices from the current DMM summary', async () => {
    const summary = document.querySelector('.text-overflow') as HTMLElement;
    Object.defineProperty(summary, 'innerText', {
      configurable: true,
      value: [
        '2025/11/10 Demo patch notice.',
        '',
        'Update details',
        'Adjusted demo asset bundle.',
        '',
        demoDividerLine,
        '',
        '※Demo patch available now.',
        'If the issue remains, please download the updated package and apply it.',
        'See the official site for the demo patch instructions.',
        '',
        demoDividerLine,
        '',
        ...demoStoryLines,
      ].join('\n'),
    });

    const infos = await getWikiData(
      dmmSubject,
      createWikiExtractContext(document)
    );

    expect(infos).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: '游戏简介',
          value: demoStoryLines.join('\n'),
          category: 'subject_summary',
        }),
      ])
    );
  });

  test('mounts the subject controls on the modern DMM title and submits data', async () => {
    const runtime: SourceRuntimeAdapter = {
      fetchHtml: vi.fn().mockResolvedValue(''),
      hydrateSubjectCover: vi.fn().mockResolvedValue(undefined),
      hydrateCharacterCover: vi.fn().mockResolvedValue(undefined),
      submitSubjectCreation: vi.fn().mockResolvedValue(undefined),
      submitCharacterCreation: vi.fn().mockResolvedValue(undefined),
      submitPersonCreation: vi.fn().mockResolvedValue(undefined),
    };

    await initSourceSubject(dmmSubject, runtime);

    const buttons = document.querySelectorAll<HTMLElement>('.e-wiki-new-subject');
    expect(buttons).toHaveLength(3);
    expect(buttons[0].parentElement?.previousElementSibling).toBe(
      document.querySelector('.productTitle')
    );

    buttons[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flushAsyncEvents();

    expect(runtime.submitSubjectCreation).toHaveBeenCalledWith(
      expect.objectContaining({
        siteConfig: dmmSubject,
        wikiData: expect.objectContaining({
          type: dmmSubject.type,
          infos: expect.arrayContaining([
            expect.objectContaining({
              name: '游戏名',
              value: 'Demo Adventure',
              category: 'subject_title',
            }),
          ]),
        }),
      })
    );
  });

  test('exports the extracted subject as JSON without opening the creation flow', async () => {
    setExportButtonsVisible(true);
    const runtime: SourceRuntimeAdapter = {
      fetchHtml: vi.fn().mockResolvedValue(''),
      hydrateSubjectCover: vi.fn().mockResolvedValue(undefined),
      hydrateCharacterCover: vi.fn().mockResolvedValue(undefined),
      submitSubjectCreation: vi.fn().mockResolvedValue(undefined),
      submitCharacterCreation: vi.fn().mockResolvedValue(undefined),
      submitPersonCreation: vi.fn().mockResolvedValue(undefined),
    };

    await initSourceSubject(dmmSubject, runtime);
    document
      .querySelector<HTMLElement>('.e-wiki-export-json')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await flushAsyncEvents();

    const exported = readDebugJson();
    expect(exported).toMatchObject({
      format: 'bnwh-export/1',
      kind: 'subject',
      site: dmmSubject.key,
      sourceUrl: location.href,
      data: {
        type: dmmSubject.type,
        subtype: dmmSubject.subType || 0,
      },
    });
    expect(exported.data.infos).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: '游戏名',
          value: 'Demo Adventure',
          category: 'subject_title',
        }),
      ])
    );
    expect(runtime.hydrateSubjectCover).toHaveBeenCalledTimes(1);
    expect(runtime.submitSubjectCreation).not.toHaveBeenCalled();
  });
});

describe('floating subject dock', () => {
  afterEach(() => {
    vi.useRealTimers();
    clearSubjectMounts();
    clearFloatingControlDock();
    clearDebugSources();
    setPreferFloatingControls(false);
    document.body.innerHTML = '';
  });

  test('auto-enables on #__nuxt, survives re-renders, and toggles visibility on SPA navigation', async () => {
    vi.useFakeTimers();
    const model: SubjectSourceDefinition = {
      key: 'steam_game',
      description: 'floating test',
      host: [],
      type: SubjectTypeId.game,
      pageSelectors: { selector: '#page' },
      controlSelector: { selector: '#title' },
      itemList: [{ name: 'title', selector: { selector: '#title' }, category: 'subject_title' }],
    };
    const runtime: SourceRuntimeAdapter = {
      fetchHtml: vi.fn().mockResolvedValue(''),
      submitSubjectCreation: vi.fn().mockResolvedValue(undefined),
      submitCharacterCreation: vi.fn().mockResolvedValue(undefined),
      submitPersonCreation: vi.fn().mockResolvedValue(undefined),
    };
    document.body.innerHTML = '<div id="__nuxt"><div id="page"><h1 id="title">Title</h1></div></div>';

    await initSourceSubject(model, runtime);

    const host = document.querySelector<HTMLElement>('.e-bnwh-floating-host')!;
    expect(host.parentElement).toBe(document.body);
    expect(document.getElementById('__nuxt')!.contains(host)).toBe(false);
    expect(host.hidden).toBe(false);

    // Full #__nuxt re-render does not remove dock
    const nuxtRoot = document.getElementById('__nuxt')!;
    nuxtRoot.innerHTML = '<div id="page"><h1 id="title">Updated</h1></div>';
    expect(host.isConnected).toBe(true);
    expect(host.hidden).toBe(false);

    // Leaving and returning to target page hides and shows dock
    nuxtRoot.innerHTML = '<div id="other">List</div>';
    await vi.advanceTimersByTimeAsync(200);
    expect(host.hidden).toBe(true);

    nuxtRoot.innerHTML = '<div id="page"><h1 id="title">Back</h1></div>';
    await vi.advanceTimersByTimeAsync(200);
    expect(host.hidden).toBe(false);
  });
});
