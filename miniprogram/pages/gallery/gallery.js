// pages/gallery/gallery —— 旧版壳页：渲染作品集组件（分享落点 / 兜底）
Page({
  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1, visible: true });
    }
  },
  onSwitch(e) {
    wx.reLaunch({ url: '/pages/main/main?tab=' + e.detail.index });
  },
  onShareAppMessage() {
    return {
      title: '婚礼客片 · WZ摄影',
      path: '/pages/gallery/gallery',
      imageUrl: '/images/share.jpg'
    };
  }
});
