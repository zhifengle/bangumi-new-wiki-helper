// @vitest-environment jsdom
import { cleanCreditCells, mergeOriginalMusic } from './tools';

function artistLink(id: number, ja: string, en: string) {
  return `<a href="/artist/${id}"><span title="${ja}" class="artistname" lang="en" style="display:none">${en}</span><span style="display:none"><em> / </em></span><span title="${en}" class="artistname" lang="ja" style="display:inline">${ja}</span></a>`;
}

function roleCell(en: string, ja: string) {
  return `<td nowrap="nowrap"><span class="label"><b><span title="${ja}" class="artistname" lang="en" style="display:none">${en}</span><span style="display:none"><em> / </em></span><span title="${en}" class="artistname" lang="ja" style="display:inline">${ja}</span></b></span></td>`;
}

function creditRows(rows: Array<[string, string, string]>) {
  const body = rows
    .map(([en, ja, valueHtml]) => `<tr class="maincred">${roleCell(en, ja)}<td width="100%">${valueHtml}</td></tr>`)
    .join('');
  return new DOMParser().parseFromString(
    `<div id="collapse_credits"><table><tbody>${body}</tbody></table></div>`,
    'text/html'
  );
}

function creditsTable(valueHtml: string) {
  return creditRows([['Composer', '作曲', valueHtml]]);
}

const morino = artistLink(714, '森野いずみ', 'Izumi Morino');
const nishizaka = artistLink(16161, '西坂恭平', 'Kyohei Nishizaka');

function visibleText(doc: Document) {
  const td = doc.querySelector('tr > td:nth-child(2)')!;
  const clone = td.cloneNode(true) as Element;
  clone.querySelectorAll('[style*="display:none"]').forEach((el) => el.remove());
  return clone.textContent!.replace(/\s+/g, ' ').trim();
}

describe('vgmdb credit cleanup', () => {
  test('drops a "from" affiliation written after the artist link', () => {
    const doc = creditsTable(`${artistLink(16161, '西坂恭平', 'Kyohei Nishizaka')} from STRIKERS`);
    cleanCreditCells(doc);
    expect(visibleText(doc)).toBe('西坂恭平');
  });

  test('keeps the separator between artists when only one has an affiliation', () => {
    const doc = creditsTable(
      `${artistLink(16161, '西坂恭平', 'Kyohei Nishizaka')} from STRIKERS, ${artistLink(714, '森野いずみ', 'Izumi Morino')}`
    );
    cleanCreditCells(doc);
    expect(visibleText(doc)).toBe('西坂恭平, 森野いずみ');
  });

  test('still drops parenthesised group names and reference markers', () => {
    const doc = creditsTable(
      `${artistLink(90, '島みやえい子', 'Eiko Shimamiya')} (feel)<span title="Referenced">*</span>`
    );
    cleanCreditCells(doc);
    expect(visibleText(doc)).toBe('島みやえい子');
  });
});

describe('vgmdb original music credits', () => {
  test('appends original composers to 作曲 with a marker', () => {
    const doc = creditRows([
      ['Original Music', '原曲', morino],
      ['Composer', '作曲', nishizaka],
    ]);
    expect(mergeOriginalMusic([{ name: '作曲', value: '西坂恭平' }], doc)).toEqual([
      { name: '作曲', value: '西坂恭平, 森野いずみ(原曲)' },
    ]);
  });

  test('adds 作曲 when the album only credits the original composer', () => {
    const doc = creditRows([['Original Music', '原曲', morino]]);
    expect(mergeOriginalMusic([{ name: '编曲', value: 'STRIKERS' }], doc)).toEqual([
      { name: '编曲', value: 'STRIKERS' },
      { name: '作曲', value: '森野いずみ(原曲)' },
    ]);
  });

  test('does not repeat a composer who is also the original composer', () => {
    const doc = creditRows([
      ['Original Music', '原曲', morino],
      ['Composer', '作曲', morino],
    ]);
    expect(mergeOriginalMusic([{ name: '作曲', value: '森野いずみ' }], doc)).toEqual([
      { name: '作曲', value: '森野いずみ' },
    ]);
  });

  test('leaves infos alone without an original music credit', () => {
    const infos = [{ name: '作曲', value: '西坂恭平' }];
    expect(mergeOriginalMusic(infos, creditsTable(nishizaka))).toEqual(infos);
  });
});
