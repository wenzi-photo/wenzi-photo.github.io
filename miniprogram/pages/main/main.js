// pages/main/main.js —— 宿主页：swiper 承载四个内容组件，连续跟手切换
const PANES = ['paneIndex', 'paneGallery', 'paneContact', 'paneMine'];
const SHARE_PATHS = [
  '/pages/index/index',
  '/pages/gallery/gallery',
  '/pages/contact/contact',
  '/pages/mine/mine'
];

Page({
  data: {
    current: 0,
    // 首页顶部轮播区锁定外层横滑；滚到介绍区后由组件上报解锁
    swipeLocked: true,
    // 底部导航栏仅在「我的」页展示，其余页隐藏
    tabBarVisible: false
  },

  onLoad(query) {
    const tab = Number(query && query.tab);
    if (!isNaN(tab) && tab >= 0 && tab < PANES.length) {
      this.setData({ current: tab });
    }
  },

  onShow() {
    this.syncTabBar();
    this.syncTabBarVisible();
  },

  syncTabBar() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: this.data.current });
    }
  },

  // 仅「我的」(index 3) 显示底部导航，首页/作品/预约隐藏
  syncTabBarVisible() {
    const visible = this.data.current === 3;
    this.setData({ tabBarVisible: visible });
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ visible });
    }
  },

  onChange(e) {
    const c = e.detail.current;
    this.setData({ current: c });
    if (c !== 0) this.setData({ swipeLocked: false });
    this.syncTabBar();
    this.syncTabBarVisible();
    this.refreshPane(c);
  },

  // 组件内跨栏跳转 / 自定义栏点击
  onSwitchPane(e) {
    const i = Number(e.detail.index);
    if (isNaN(i) || i < 0 || i >= PANES.length) return;
    if (i !== this.data.current) {
      this.setData({ current: i });
      if (i !== 0) this.setData({ swipeLocked: false });
    }
    this.syncTabBar();
    this.syncTabBarVisible();
    this.refreshPane(i);
  },

  switchPane(i) {
    this.onSwitchPane({ detail: { index: i } });
  },

  // 首页上报：顶部锁定 / 介绍区解锁外层横滑
  onSwipeLock(e) {
    this.setData({ swipeLocked: !!e.detail.locked });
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
