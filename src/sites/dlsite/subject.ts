import {
  InfoConfig,
  Selector,
  SelectorInput,
  SubjectSourceDefinition,
  SubjectTypeId,
} from '../../interface/wiki';

const modernDoujinFloorSelector = [
  '.nav-floor-item.is-active a[href*="/maniax/"]',
  '.nav-floor-item.is-active a[href*="/home/"]',
  '.nav-floor-item.is-active a[href*="/girls/"]',
  '.nav-floor-item.is-active a[href*="/bl/"]',
  '.nav-floor-item.is-active a[href*="/garumani/"]',
].join(', ');

const modernCommercialFloorSelector = [
  '.nav-floor-item.is-active a[href*="/pro/"]',
  '.nav-floor-item.is-active a[href*="/soft/"]',
  '.nav-floor-item.is-active a[href*="/girls-pro/"]',
].join(', ');

export const dlsiteCreatorFieldKeywords: Record<string, string[]> = {
  作者: ['作者'],
  原画: ['イラスト', '插画'],
  剧本: ['シナリオ', '剧情'],
  声优: ['声優', '声优'],
  音乐: ['音乐', '音楽'],
};

export const dlsiteSubject: SubjectSourceDefinition = {
  key: 'dlsite_game',
  description: 'dlsite游戏',
  host: ['dlsite.com', 'www.dlsite.com'],
  type: SubjectTypeId.game,
  pageSelectors: [
    {
      selector: '.floorTab-item.type-doujin.is-active',
    },
    {
      selector: '.floorTab-item.type-com.is-active',
    },
    {
      selector: modernDoujinFloorSelector,
    },
    {
      selector: modernCommercialFloorSelector,
    },
  ],
  controlSelector: [
    {
      selector: '#work_name',
    },
  ],
  controlMount: 'floating',
  itemList: [],
};

const legacyOutlineSelector: Selector = {
  selector: '#work_outline',
  subSelector: 'th',
  sibling: true,
};

const modernOutlineSelector: Selector = {
  selector: '.c-productInfoPc__list--outline',
  subSelector: 'dt.c-productInfo__key',
  sibling: true,
};

function createOutlineSelector(keyWord: string[]): SelectorInput {
  return [
    {
      keyWord,
      ...legacyOutlineSelector,
    },
    {
      keyWord,
      ...modernOutlineSelector,
    },
  ];
}

const arrDict: Array<{
  name: string;
  key: string[];
  category?: InfoConfig['category'];
}> = [
  {
    name: '发行日期',
    key: ['販売日', '贩卖日', '販賣日'],
    category: 'date',
  },
  // {
  //   name: '游戏类型',
  //   key: ['ジャンル', '分类'],
  // },
  {
    name: '作者',
    key: dlsiteCreatorFieldKeywords['作者'],
  },
  {
    name: '原画',
    key: dlsiteCreatorFieldKeywords['原画'],
  },
  {
    name: '剧本',
    key: dlsiteCreatorFieldKeywords['剧本'],
  },
  {
    name: '声优',
    key: dlsiteCreatorFieldKeywords['声优'],
  },
  {
    name: '音乐',
    key: dlsiteCreatorFieldKeywords['音乐'],
  },
];

const configArr = arrDict.map((obj) => {
  const r = {
    name: obj.name,
    selector: createOutlineSelector(obj.key),
  } as InfoConfig;
  if (obj.category) {
    r.category = obj.category;
  }
  return r;
});
dlsiteSubject.itemList.push(
  {
    name: '游戏名',
    selector: [
      {
        selector: '#work_name [data-component="work-title-text"]',
      },
      {
        selector: '#work_name',
      },
    ],
    category: 'subject_title',
  },
  {
    // name: '社团名',
    name: '开发',
    selector: [
      {
        selector: '#work_maker .maker_name a',
      },
      {
        selector: '.c-productInfoPc__list--maker .c-productInfo__makerName',
      },
      {
        selector: '.c-productInfo__makerName',
      },
    ],
  },
  ...configArr,
  {
    name: 'cover',
    selector: [
      {
        selector:
          '#work_left div.slider_body_inner.swiper-container-horizontal > ul > li.slider_item:first-child > picture > img',
      },
      {
        selector:
          '#work_visual .key-visual-slider .keen-slider__slide:first-child picture > img',
      },
      {
        selector:
          '#work_visual .key-visual-slider .keen-slider__slide:first-child img',
      },
    ],
    category: 'cover',
  },
  {
    name: '游戏简介',
    selector: [
      {
        selector: '.work_parts_container',
        subSelector: '.work_parts_heading',
        keyWord: 'あらすじ',
        sibling: true,
      },
      {
        selector: '#intro-title + div',
      },
      {
        selector: '.c-productContent__text',
      },
      {
        selector: '.c-productContent',
      },
    ],
    category: 'subject_summary',
  },
  {
    name: 'website',
    selector: [
      {
        selector: '#work_name > a',
      },
      {
        selector: 'link[rel="canonical"]',
      },
    ],
    category: 'website',
  }
);

dlsiteSubject.defaultInfos = [
  {
    name: '平台',
    value: 'PC',
    category: 'platform',
  },
  {
    name: 'subject_nsfw',
    value: '1',
    category: 'checkbox',
  },
];

