// pages/pricing/pricing.js
const data = require('../../libs/data');
const nav = require('../../libs/swipe').swipe(2);

const TERMS = [
  {
    no: '01',
    title: '定金注意事项',
    en: 'DEPOSIT',
    items: [
      '预收档期定金 ¥1000，档期以到账为准，不接受口头预留；尾款 ¥1180，拍摄完成当天结清，尾款结清后即可交付全部底片。',
      '新人个人原因取消：定金不予退还，可帮忙优先协商转让档期（有合适档期前提下）。',
      '可免费改期 1 次，以摄影师有空档为准；改期后撞档，订单 1 年内可转让（需有可安排档期）。',
      '如摄影师遇到突发情况无法到场，会优先协调同水准替补；无法安排则全额退还已收款。'
    ]
  },
  {
    no: '02',
    title: '拍摄说明',
    en: 'SHOOTING',
    items: [
      '默认回乡祭祖不跟拍、车队行驶途中不拍摄、不拍送客，如需拍摄以上内容，可提前沟通。',
      '整体服务时长从新娘化妆 1 小时后开始拍摄，至男方敬酒礼结束。',
      '单机拍摄从女方这边开始；如需同步拍摄男方，可增加副机位，费用 +1680 元。'
    ]
  },
  {
    no: '03',
    title: '交付说明',
    en: 'DELIVERY',
    items: [
      '付清尾款当天交付全部底片；预告精修 3 天内出，五一、国庆假期 7 天内出；全部精修 7 天出。若预告先出，剩余精修最迟 30 日内交付。',
      '精修默认由摄影师本人挑选，覆盖当天所有环节；如需客户自行挑精修，以提交选图时间开始计算交付周期，交付时效以新人选图、回复确认为准。',
      '套餐精修成品确认无误前，最多可更换 3 张底片重新精修；确认无误后，不再更换图片、不重做风格调整。',
      '所有照片以百度网盘链接 + 提取码方式交付。',
      '成片默认允许摄影师在网络平台作为客片发表；不希望公开，请提前告知。'
    ]
  },
  {
    no: '04',
    title: '其他费用说明',
    en: 'ADDITIONAL',
    items: [
      '打车：来回顺风车费用实报实销。',
      '自驾：按导航来回路程，1.5 元 / 公里收取路费。',
      '拍摄时间早于凌晨 4:00、晚于 20:00，超时费 300 元 / 小时，满 30 分钟按 1 小时计费。'
    ]
  }
];

Page({
  data: {
    loading: true,
    packages: [],
    main: null,
    terms: TERMS,
    swipeX: 0,
    swipeTransition: 'none'
  },

  onTouchStart: nav.onTouchStart,
  onTouchMove: nav.onTouchMove,
  onTouchEnd: nav.onTouchEnd,
  noop: nav.noop,

  onLoad() {
    this.load();
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 2 });
    }
    if (this._shown) this.load(true);
    this._shown = true;
  },

  onPullDownRefresh() {
    this.load(true).then(() => wx.stopPullDownRefresh());
  },

  async load(force) {
    this.setData({ loading: !force });
    try {
      const [list, site] = await Promise.all([data.getPackages(force), data.getSite(force)]);
      const terms = (site && site.terms && site.terms.length) ? site.terms : TERMS;
      const main = (list && list[0]) || null;
      if (main) {
        main.incLine = (main.includes || []).join(' | ');
        if (main.poster) {
          const signed = await data.signPhotos([main.poster], 3600 * 24 * 365);
          main.posterUrl = signed[0] || '';
        } else {
          main.posterUrl = '';
        }
      }
      this.setData({ packages: list || [], main, terms, loading: false });
    } catch (e) {
      console.error('[pricing] 加载失败', e);
      this.setData({ loading: false });
    }
  },

  goBook() {
    wx.switchTab({ url: '/pages/contact/contact' });
  },

  onShareAppMessage() {
    return {
      title: '婚礼跟拍 ¥2180 · 单机全程跟拍',
      path: '/pages/pricing/pricing',
      imageUrl: 'https://wenzi-photo-d5g7d8v4ld307c0af-1307328963.tcloudbaseapp.com/work_photos/share.jpg'
    };
  }
});
