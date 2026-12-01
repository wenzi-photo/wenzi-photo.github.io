// pages/mine/mine —— 旧版壳页：渲染我的组件（分享落点 / 兜底）
Page({
  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 3, visible: true });
    }
  },
  onSwitch(e) {
    wx.reLaunch({ url: '/pages/main/main?tab=' + e.detail.index });
  }
});
