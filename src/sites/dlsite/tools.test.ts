// @vitest-environment jsdom
import { dlsiteTools } from './tools';

const globalAny = globalThis as Record<string, unknown>;
const originalLocation = globalAny.location;

function setLocation(url: string) {
  Object.defineProperty(globalAny, 'location', {
    configurable: true,
    value: new URL(url),
  });
}

describe('dlsite tools', () => {
  afterAll(() => {
    Object.defineProperty(globalAny, 'location', {
      configurable: true,
      value: originalLocation,
    });
  });

  test('afterGetWikiData adds DLsite product page to 链接, not website', async () => {
    setLocation(
      'https://www.dlsite.com/maniax/work/=/product_id/RJ266116.html?locale=ja_JP'
    );

    const result = await dlsiteTools.hooks!.afterGetWikiData!([]);

    expect(result).toEqual([
      {
        name: '链接',
        value:
          'DLsite|https://www.dlsite.com/maniax/work/=/product_id/RJ266116.html',
        category: 'listItem',
      },
    ]);
  });

  test('afterGetWikiData converts extracted DLsite website values to 链接', async () => {
    setLocation('https://bgm.tv/new_subject/4');

    const result = await dlsiteTools.hooks!.afterGetWikiData!([
      {
        name: 'website',
        value: 'https://www.dlsite.com/maniax/work/=/product_id/RJ297120.html',
        category: 'website',
      },
    ]);

    expect(result).toEqual([
      {
        name: '链接',
        value:
          'DLsite|https://www.dlsite.com/maniax/work/=/product_id/RJ297120.html',
        category: 'listItem',
      },
    ]);
  });

  test('afterGetWikiData converts relative DLsite website values on DLsite pages', async () => {
    setLocation(
      'https://www.dlsite.com/maniax/work/=/product_id/RJ309886.html'
    );

    const result = await dlsiteTools.hooks!.afterGetWikiData!([
      {
        name: 'website',
        value: '/maniax/work/=/product_id/RJ309886.html',
        category: 'website',
      },
    ]);

    expect(result).toEqual([
      {
        name: '链接',
        value:
          'DLsite|https://www.dlsite.com/maniax/work/=/product_id/RJ309886.html',
        category: 'listItem',
      },
    ]);
  });

  test('afterGetWikiData normalizes http DLsite canonical website values to https', async () => {
    setLocation(
      'https://www.dlsite.com/maniax/work/=/product_id/RJ01775277.html'
    );

    const result = await dlsiteTools.hooks!.afterGetWikiData!([
      {
        name: 'website',
        value: 'http://www.dlsite.com/maniax/work/=/product_id/RJ01775277.html',
        category: 'website',
      },
    ]);

    expect(result).toEqual([
      {
        name: '链接',
        value:
          'DLsite|https://www.dlsite.com/maniax/work/=/product_id/RJ01775277.html',
        category: 'listItem',
      },
    ]);
  });

  test('afterGetWikiData joins multiple adjacent creator links in modern outline without slash separators', async () => {
    setLocation(
      'https://www.dlsite.com/maniax/work/=/product_id/RJ01775277.html'
    );
    const dom = new DOMParser().parseFromString(
      `<dl class="c-productInfoPc__list--outline">
        <dt class="c-productInfo__key">イラスト</dt><dd><a href="/a">絵師A</a><a href="/b">絵師B</a></dd>
        <dt class="c-productInfo__key">シナリオ</dt><dd>脚本A / 脚本B</dd>
        <dt class="c-productInfo__key">声優</dt><dd><a href="/1">声優A</a> その他 <a href="/2">声優B</a></dd>
      </dl>`,
      'text/html'
    );

    const result = await dlsiteTools.hooks!.afterGetWikiData!(
      [
        { name: '原画', value: '絵師A絵師B' },
        { name: '剧本', value: '脚本A / 脚本B' },
        { name: '声优', value: '声優A その他 声優B' },
      ],
      undefined,
      dom
    );

    expect(result).toEqual(
      expect.arrayContaining([
        { name: '原画', value: '絵師A, 絵師B' },
        { name: '剧本', value: '脚本A, 脚本B' },
        { name: '声优', value: '声優A その他 声優B' },
      ])
    );
  });
});
