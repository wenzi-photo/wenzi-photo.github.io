// pages/pricing/pricing —— 旧版壳页：渲染套餐组件（分享落点 / 兜底）
Page({
  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 2 });
    }
  },
  onSwitch(e) {
    wx.reLaunch({ url: '/pages/main/main?tab=' + e.detail.index });
  },
  onShareAppMessage() {
    return {
      title: '婚礼跟拍 ¥2180 · 单机全程跟拍',
      path: '/pages/pricing/pricing',
      imageUrl: '/images/share.jpg'
    };
  }
});
