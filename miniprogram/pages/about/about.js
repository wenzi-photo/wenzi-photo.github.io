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

  // 进管理页（页内会校验口令）
  onTapVer() {
    wx.navigateTo({ url: '/pages/admin/admin' });
  },

  onShareAppMessage() {
    return { title: '关于我 · 蚊子婚礼跟拍', path: '/pages/index/index' };
  }
});
