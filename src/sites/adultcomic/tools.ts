import { SingleInfo } from '../../interface/subjectInfo';
import { SubjectSourceDefinition } from '../../interface/wiki';
import { getImageDataByURL } from '../../utils/dealImage';
import type { WikiExtractRoot } from '../core/context';
import { SubjectTools } from '../catalogTypes';

function queryAuthorItems(queryRoot: ParentNode): Element[] {
  const legacyItems = Array.from(
    queryRoot.querySelectorAll('#info-table > div.info-box .author-list > li')
  );
  if (legacyItems.length) {
    return legacyItems;
  }
  return Array.from(
    queryRoot.querySelectorAll('#book-information .book-info .author-icn li')
  );
}

export const adultComicTools: SubjectTools = {
  hooks: {
    async afterGetWikiData(
      infos: SingleInfo[],
      _model?: SubjectSourceDefinition,
      root?: WikiExtractRoot
    ) {
      const queryRoot: ParentNode =
        root && 'querySelectorAll' in root ? root : document;
      const res: SingleInfo[] = [];
      for (const info of infos) {
        const newInfo: SingleInfo = { ...info };
        if (info.name === '作者') {
          const lists = queryAuthorItems(queryRoot);
          if (lists.length > 1) {
            newInfo.value = lists
              .map((node) => node.textContent?.trim() || '')
              .filter(Boolean)
              .join(', ');
          }
        }
        res.push(newInfo);
      }
      if (!res.some((obj) => obj.name === 'cover')) {
        const url = (
          queryRoot.querySelector('meta[property="og:image"]') as HTMLMetaElement
        )?.content;
        if (url) {
          let dataUrl = url;
          try {
            dataUrl = await getImageDataByURL(url);
          } catch {}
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
};


