// pages/about/about.js
const data = require('../../libs/data');

Page({
  data: {
    profile: data.DEFAULT_PROFILE,
    loading: true
  },

  onLoad() {
    this.load();
  },

  async load() {
    try {
      const profile = await data.getProfile();
      this.setData({ profile, loading: false });
      wx.setNavigationBarTitle({ title: '关于 ' + (profile.name || '') });
    } catch (e) {
      this.setData({ loading: false });
    }
  },

  goContact() {
    wx.switchTab({ url: '/pages/contact/contact' });
  },

  // 连点版本号 6 次进管理
  onTapVer() {
    this._taps = (this._taps || 0) + 1;
    if (this._taps < 6) {
      if (this._taps >= 3) {
        wx.showToast({ title: '还差 ' + (6 - this._taps) + ' 次', icon: 'none', duration: 500 });
      }
      return;
    }
    this._taps = 0;
    wx.navigateTo({ url: '/pages/admin/admin' });
  },

  onShareAppMessage() {
    return { title: '关于我 · 蚊子婚礼跟拍', path: '/pages/index/index' };
  }
});
