// components/panes/index —— 首页：顶部横幅轮播（上滑原位收缩成小预览）+ 下方简介内容
const data = require('../../../libs/data');

Component({
  options: { styleIsolation: 'apply-shared' },
  data: {
    profile: data.DEFAULT_PROFILE,
    slides: data.DEFAULT_SLIDES,
    heroP: 0,
    scrollTop: 0,
    animating: false,
    collapsed: false,
    bodyBg: '/images/bg-lawn.jpg',
    tabBarH: 0,
    heroHeight: 0,   // 全屏态横幅高度 px（窗口高 − 导航栏）
    heroBoxH: 0,     // 当前横幅高度 px（随进度在全屏态/收起态之间插值）
    miniH: 0,        // 收起态小预览高度 px
    current: 0
  },

  lifetimes: {
    attached() {
      this.loadProfile();
      this.measureChrome();
      this.reportLock(true);
    }
  },

  methods: {
    noop() {},

    async refresh() {
      this.loadProfile();
    },

    async loadProfile() {
      try {
        const p = await data.getProfile(true);
        const slides = (p && p.heroSlides && p.heroSlides.length) ? p.heroSlides : data.DEFAULT_SLIDES;
        const bodyBg = (p && p.bodyBg) || '/images/bg-lawn.jpg';
        this.setData({ profile: p || {}, slides, bodyBg });
        if (p) wx.setNavigationBarTitle({ title: p.brand || '文子婚礼摄影' });
      } catch (e) {
        console.warn('[index] 简介读取失败', e);
      }
    },

    // 读取窗口尺寸并实测底部导航栏高度；全屏态横幅高 = 窗口高 − 导航栏高
    measureChrome() {
      const app = getApp();
      let winH = 0, winW = 375;
      try {
        const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
        winH = info.windowHeight || 0;
        winW = info.windowWidth || 375;
      } catch (e) { /* 兜底走 CSS */ }
      this._winH = winH;
      this._winW = winW;
      const cached = (app.globalData && app.globalData.tabBarH) || 0;
      this._applyTabBarH(cached);

      const page = getCurrentPages().pop();
      const tb = page && typeof page.getTabBar === 'function' && page.getTabBar();
      if (!tb) return;
      wx.createSelectorQuery().in(tb).select('.tab-bar').boundingClientRect((r) => {
        if (r && r.height) {
          if (app.globalData) app.globalData.tabBarH = r.height;
          this._applyTabBarH(r.height);
        }
      }).exec();
    },

    _applyTabBarH(h) {
      const winH = this._winH, winW = this._winW || 375;
      const miniH = Math.round(150 * winW / 750);
      const heroHeight = winH && h ? winH - h : 0;
      this.setData({
        tabBarH: h,
        miniH,
        heroHeight,
        heroBoxH: heroHeight || 0
      });
    },

    onScroll(e) {
      const top = (e.detail && e.detail.scrollTop) || 0;
      this._lastTop = top;
      const range = Math.max(1, (this.data.heroHeight || 0) - this.data.miniH);
      const p = this.data.heroHeight ? Math.min(1, Math.max(0, top / range)) : 0;
      const boxH = this.data.heroHeight
        ? Math.round(this.data.heroHeight * (1 - p) + this.data.miniH * p)
        : 0;
      this.reportLock(p < 0.98);
      if (Math.abs(p - (this._p || 0)) > 0.01 || boxH !== this._boxH) {
        this._p = p;
        this._boxH = boxH;
        this.setData({ heroP: p, heroBoxH: boxH });
      }
    },

    onTouchStart() {
      this._dragging = true;
      this._startTop = this._lastTop || 0;
      this._startTime = Date.now();
    },

    // 手势结束：轻划或快速甩动即吸附收起 / 回弹全屏；到位后横幅停在小预览高度，介绍区可继续滚动
    onTouchEnd() {
      this._dragging = false;
      if (this._snapping || !this.data.heroHeight) return;
      const top = this._lastTop || 0;
      const range = Math.max(1, this.data.heroHeight - this.data.miniH);
      const TH = range * 0.18;
      const dt = Date.now() - (this._startTime || Date.now());
      const dy = top - (this._startTop || 0);
      const v = dt > 0 ? dy / dt : 0; // px/ms，上滑为正

      // 已在介绍态：回落到顶部附近，或在交界区快速下拉，才恢复全屏
      if (this.data.collapsed) {
        const nearTop = top < range * 0.5;
        if (top < TH || (nearTop && v < -0.25)) {
          this._snapping = true;
          this.setData({ animating: true, scrollTop: 0, heroP: 0, collapsed: false, heroBoxH: this.data.heroHeight });
          this.reportLock(true);
          setTimeout(() => { this._snapping = false; this.setData({ animating: false }); }, 300);
        }
        return;
      }

      this._snapping = true;
      this.setData({ animating: true });
      if (top > TH || v > 0.25) {
        // 收起：横幅缩到小预览高度，介绍区顶上
        this.setData({ scrollTop: range, heroP: 1, collapsed: true, heroBoxH: this.data.miniH });
        this.reportLock(false);
      } else {
        // 回弹：回到全屏轮播
        this.setData({ scrollTop: 0, heroP: 0, collapsed: false, heroBoxH: this.data.heroHeight });
        this.reportLock(true);
      }
      setTimeout(() => { this._snapping = false; this.setData({ animating: false }); }, 300);
    },

    reportLock(locked) {
      if (this._locked === locked) return;
      this._locked = locked;
      this.triggerEvent('swipe-lock', { locked });
    },

    switchPane(index) {
      this.triggerEvent('switch-pane', { index });
    },

    onSwiperChange(e) {
      this.setData({ current: (e.detail && e.detail.current) || 0 });
    },

    // 点按收起后的小预览横幅：还原成全屏大图
    expandHero() {
      if (this._snapping || !this.data.collapsed) return;
      this._snapping = true;
      this.setData({ animating: true, scrollTop: 0, heroP: 0, collapsed: false, heroBoxH: this.data.heroHeight });
      this.reportLock(true);
      setTimeout(() => { this._snapping = false; this.setData({ animating: false }); }, 300);
    },

    goWorks() { this.switchPane(1); },
    goContact() { this.switchPane(2); },
    goAbout() { wx.navigateTo({ url: '/pages/about/about' }); }
  }
});
