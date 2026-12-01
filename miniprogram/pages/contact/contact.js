// pages/contact/contact —— 旧版壳页：渲染预约组件（分享落点 / 兜底）
Page({
  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 2, visible: false });
    }
  },
  onSwitch(e) {
    wx.reLaunch({ url: '/pages/main/main?tab=' + e.detail.index });
  },
  onShareAppMessage() {
    return { title: '约拍 · WZ摄影', path: '/pages/index/index' };
  }
});
