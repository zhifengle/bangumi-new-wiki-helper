import {
  InfoConfig,
  Selector,
  SubjectSourceDefinition,
  SubjectTypeId,
} from '../../interface/wiki';

export const adultComicSubject: SubjectSourceDefinition = {
  key: 'adultcomic',
  description: 'adultcomic',
  host: ['adultcomic.dbsearch.net'],
  type: SubjectTypeId.book,
  pageSelectors: [
    {
      selector:
        '#pankuz > ol > li:nth-child(1) > a[href*="adultcomic.dbsearch.net"]',
    },
    {
      selector:
        'nav.breadcrumb ol > li:first-child > a[href*="adultcomic.dbsearch.net"]',
    },
    {
      selector: 'section#book-information',
    },
  ],
  controlSelector: [
    {
      selector: '#h2-icon-bk',
    },
    {
      selector: '#h2-icon-wk',
    },
    {
      selector: 'article > h1.book-title',
    },
    {
      selector: 'h1.book-title',
    },
  ],
  itemList: [],
};

const commonSelectors: Selector[] = [
  {
    selector: '#info-table > div.info-box > dl',
    subSelector: 'dt',
    sibling: true,
  },
  {
    selector: '#book-information .book-info table',
    subSelector: 'th',
    sibling: true,
  },
];
const genSelectors = (keyWord: string | string[]) =>
  commonSelectors.map((s) => {
    return {
      ...s,
      keyWord,
    };
  });

adultComicSubject.itemList.push(
  {
    name: '名称',
    selector: [
      {
        selector: '#h2-icon-bk',
      },
      {
        selector: 'article > h1.book-title',
      },
      {
        selector: 'h1.book-title',
      },
    ],
    category: 'subject_title',
  },
  // 图片使用的懒加载. 在 hook 里面读取 data-src
  {
    name: 'cover',
    selector: [
      {
        selector: '#sample-image > figure > a',
      },
      {
        selector: '#info-table > .img-box > img',
      },
      {
        selector: '#book-information picture.book-image > img',
      },
      {
        selector: '#book-information .book-image img',
      },
    ],
    category: 'cover',
  },
  {
    name: 'ISBN',
    selector: genSelectors('ISBN'),
    category: 'ISBN',
  },
  {
    name: '发售日',
    selector: genSelectors('発売日'),
    category: 'date',
    pipes: ['k', 'date'],
  },
  {
    name: '出版社',
    selector: genSelectors('出版社'),
  },
  {
    name: '书系',
    selector: genSelectors(['レーベル']),
  },
  {
    name: '页数',
    selector: genSelectors(['ページ']),
    pipes: ['num'],
  },
  {
    name: '作者',
    selector: [
      {
        selector: '#info-table > div.info-box .author-list > li',
      },
      {
        selector: '#book-information .book-info .author-icn li',
      },
      ...genSelectors(['漫画家', '著者']),
    ],
    category: 'creator',
  },
  {
    name: '价格',
    selector: genSelectors(['本体価格', '価格']),
  },
  {
    name: '内容简介',
    selector: [
      {
        selector: '#comment-clist > .iteminfo-box',
        subSelector: 'h4',
        sibling: true,
        keyWord: ['内容紹介'],
      },
      {
        selector: 'article',
        subSelector: 'section > h2',
        sibling: true,
        keyWord: ['内容紹介'],
      },
    ],
    category: 'subject_summary',
  }
);

