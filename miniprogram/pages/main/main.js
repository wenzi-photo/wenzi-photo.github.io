// pages/main/main.js —— 宿主页：swiper 承载五个内容组件，连续跟手切换
const PANES = ['paneIndex', 'paneGallery', 'panePricing', 'paneContact', 'paneMine'];
const SHARE_PATHS = [
  '/pages/index/index',
  '/pages/gallery/gallery',
  '/pages/pricing/pricing',
  '/pages/contact/contact',
  '/pages/mine/mine'
];

Page({
  data: {
    current: 0
  },

  onLoad(query) {
    const tab = Number(query && query.tab);
    if (!isNaN(tab) && tab >= 0 && tab < PANES.length) {
      this.setData({ current: tab });
    }
  },

  onShow() {
    this.syncTabBar();
  },

  syncTabBar() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: this.data.current });
    }
  },

  onChange(e) {
    const c = e.detail.current;
    this.setData({ current: c });
    this.syncTabBar();
    this.refreshPane(c);
  },

  // 组件内跨栏跳转 / 自定义栏点击
  onSwitchPane(e) {
    const i = Number(e.detail.index);
    if (isNaN(i) || i < 0 || i >= PANES.length) return;
    if (i !== this.data.current) this.setData({ current: i });
    this.syncTabBar();
    this.refreshPane(i);
  },

  switchPane(i) {
    this.onSwitchPane({ detail: { index: i } });
  },

  refreshPane(i) {
    const comp = this.selectComponent('#' + PANES[i]);
    if (comp && typeof comp.refresh === 'function') comp.refresh();
  },

  onShareAppMessage() {
    return {
      title: 'WZ摄影｜婚礼跟拍',
      path: SHARE_PATHS[this.data.current] || SHARE_PATHS[0]
    };
  }
});
