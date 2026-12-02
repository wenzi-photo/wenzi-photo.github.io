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
    wx.navigateTo({ url: '/pages/dash/dash' });
  },

  onShareAppMessage() {
    return {
      title: '关于我 · WZ摄影',
      path: '/pages/about/about',
      imageUrl: '/images/share.jpg'
    };
  }
});
