// pages/pricing/pricing.js
const data = require('../../libs/data');
const app = getApp();

Page({
  data: {
    loading: true,
    list: [],
    note: '以上为参考档位，具体以沟通确认为准。定金锁档期，尾款交付前结清。'
  },

  onLoad() {
    this.load();
  },

  onShow() {
    if (this._shown) this.load(true);
    this._shown = true;
  },

  onPullDownRefresh() {
    this.load(true).then(() => wx.stopPullDownRefresh());
  },

  async load(force) {
    this.setData({ loading: !force });
    try {
      const list = await data.getPackages(force);
      this.setData({ list, loading: false });
    } catch (e) {
      console.error('[pricing] 加载失败', e);
      this.setData({ loading: false, list: data.DEFAULT_PACKAGES });
    }
  },

  goBook(e) {
    const name = e.currentTarget.dataset.name || '';
    app.globalData.bookingPackage = name;
    wx.switchTab({ url: '/pages/contact/contact' });
  },

  onShareAppMessage() {
    return { title: '套餐与档期 · 蚊子婚礼跟拍', path: '/pages/pricing/pricing' };
  }
});
