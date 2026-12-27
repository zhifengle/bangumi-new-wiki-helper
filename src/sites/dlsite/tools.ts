import { getStringValue, SingleInfo } from '../../interface/subjectInfo';
import {
  CharacterSourceDefinition,
  SubjectSourceDefinition,
} from '../../interface/wiki';
import { getImageDataByURL } from '../../utils/dealImage';
import { dealDate } from '../../utils/utils';
import type { WikiExtractRoot } from '../core/context';
import { CharacterTools, SubjectTools } from '../catalogTypes';
import { dlsiteCreatorFieldKeywords } from './subject';

function normalizeDlsiteUrl(rawUrl: string): string {
  const url = rawUrl.startsWith('/') ? location.origin + rawUrl : rawUrl;
  return url.replace(/^http:\/\/((?:www\.)?dlsite\.com\/)/i, 'https://$1');
}

function extractModernCreatorLinks(
  infoName: string,
  queryRoot: ParentNode
): string | undefined {
  const keywords = dlsiteCreatorFieldKeywords[infoName];
  if (!keywords?.length) return undefined;
  const outline = queryRoot.querySelector('.c-productInfoPc__list--outline');
  if (!outline) return undefined;
  const keys = Array.from(outline.querySelectorAll('dt.c-productInfo__key'));
  const targetKey = keys.find((dt) => {
    const label = dt.textContent?.trim() || '';
    return keywords.some((kw) => label.toLowerCase().includes(kw.toLowerCase()));
  });
  const valueEl = targetKey?.nextElementSibling;
  if (!valueEl) return undefined;
  const anchors = Array.from(valueEl.querySelectorAll('a'));
  if (anchors.length < 2) return undefined;
  const hasNonSeparatorText = Array.from(valueEl.childNodes).some((node) => {
    if (node.nodeType !== Node.TEXT_NODE) return false;
    const text = (node.textContent || '').replace(/[\s/／,、]+/g, '');
    return text.length > 0;
  });
  if (hasNonSeparatorText) return undefined;
  const names = anchors
    .map((a) => a.textContent?.trim() || '')
    .filter(Boolean);
  return names.length >= 2 ? names.join(', ') : undefined;
}

export const dlsiteTools: SubjectTools = {
  hooks: {
    async afterGetWikiData(
      infos: SingleInfo[],
      _model?: SubjectSourceDefinition,
      root?: WikiExtractRoot
    ) {
      const queryRoot: ParentNode =
        root && 'querySelector' in root ? root : document;
      const res: SingleInfo[] = [];
      for (const info of infos) {
        let val = info.value;
        const stringValue = getStringValue(info.value);
        if (
          stringValue &&
          !/http/.test(stringValue) &&
          ['原画', '剧本', '音乐', '游戏类型', '声优', '作者'].includes(info.name)
        ) {
          const modernLinks = extractModernCreatorLinks(info.name, queryRoot);
          if (modernLinks) {
            val = modernLinks;
          } else {
            const v = stringValue.split('/');
            if (v && v.length > 1) {
              val = v.map((s: string) => s.trim()).join(', ');
            }
          }
        }
        if (info.name === 'website' && stringValue) {
          const url = normalizeDlsiteUrl(stringValue);
          res.push({
            ...info,
            name: '链接',
            value: `DLsite|${url}`,
            category: 'listItem',
          });
          continue;
        }
        res.push({
          ...info,
          value: val,
        });
      }
      if (
        location.hostname.includes('dlsite.com') &&
        !res.some((info) => info.name === '链接')
      ) {
        res.push({
          name: '链接',
          value: `DLsite|${normalizeDlsiteUrl(location.origin + location.pathname)}`,
          category: 'listItem',
        });
      }
      const cover = infos.find((obj) => obj.name === 'cover');
      if (!cover) {
        let url = (
          queryRoot.querySelector('meta[property="og:image"]') as HTMLMetaElement
        )?.content;
        if (url) {
          let dataUrl = url;
          try {
            if (url) {
              dataUrl = await getImageDataByURL(url, {
                headers: {
                  Referer: url,
                },
              });
            }
          } catch (error) {}
          res.push({
            category: 'cover',
            name: 'cover',
            value: {
              url,
              dataUrl,
            },
          });
        }
      }
      return res;
    },
  },
  filters: [
    {
      category: 'date',
      dealFunc(str: string) {
        if (/年/.test(str)) {
          return dealDate(str.replace(/日.+$/, '日'));
        }
        return str;
      },
    },
  ],
};

export const dlsiteCharaTools: CharacterTools = {
  hooks: {
    async afterGetWikiData(
      infos: SingleInfo[],
      model: CharacterSourceDefinition,
      el: Element
    ) {
      const res: SingleInfo[] = [...infos];
      const txt = el.querySelector('p')?.textContent || '';
      res.push({
        name: '姓名',
        value: txt.split('\n')[0],
        category: 'crt_name',
      });
      res.push({
        name: 'CV',
        value: (txt.split('\n').find((s) => s.includes('CV')) || '')
          .replace('CV:', '')
          .trim(),
      });
      let idx = txt.indexOf('\n\n');
      if (idx === -1) {
        idx = 0;
      } else {
        idx = idx + 2;
      }
      res.push({
        name: '人物简介',
        value: txt.slice(idx),
        category: 'crt_summary',
      });
      return res;
    },
  },
};



