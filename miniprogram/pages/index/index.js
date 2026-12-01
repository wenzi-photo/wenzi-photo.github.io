// pages/index/index —— 旧版壳页：渲染首页组件（分享落点 / 兜底）
Page({
  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 0 });
    }
  },
  onSwitch(e) {
    wx.reLaunch({ url: '/pages/main/main?tab=' + e.detail.index });
  },
  onShareAppMessage() {
    return {
      title: 'WZ摄影｜婚礼跟拍',
      path: '/pages/index/index',
      imageUrl: 'https://wenzi-photo-d5g7d8v4ld307c0af-1307328963.tcloudbaseapp.com/work_photos/share.jpg'
    };
  }
});
