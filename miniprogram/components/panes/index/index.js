// components/panes/index —— 首页：半屏轮播 + 下方简介内容
const data = require('../../../libs/data');

Component({
  options: { styleIsolation: 'apply-shared' },
  data: {
    profile: data.DEFAULT_PROFILE,
    slides: data.DEFAULT_SLIDES,
    heroH: 0,
    heroP: 0,
    scrollTop: 0,
    animating: false,
    collapsed: false,
    bodyBg: '/images/bg-lawn.jpg',
    tabBarH: 0,
    heroHeight: 0,
    current: 0
  },

  lifetimes: {
    attached() {
      this.loadProfile();
      this.measureChrome();
      this.measureHero();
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

    // 读取窗口高度并实测底部导航栏高度，首屏高度 = 窗口高 − 导航栏高（各机型自适应）
    measureChrome() {
      const app = getApp();
      let winH = 0;
      try {
        const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
        winH = info.windowHeight || 0;
      } catch (e) { /* 兜底走 CSS */ }
      this._winH = winH;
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
      this.setData({ tabBarH: h, heroHeight: this._winH && h ? this._winH - h : 0 });
    },

    measureHero() {
      wx.nextTick(() => {
        this.createSelectorQuery().select('.hero').boundingClientRect((r) => {
          if (r && r.height) {
            this.setData({ heroH: r.height });
            this.reportLock(true);
          }
        }).exec();
      });
    },

    onScroll(e) {
      const top = (e.detail && e.detail.scrollTop) || 0;
      this._lastTop = top;
      const locked = this.data.heroH ? top < this.data.heroH - 60 : true;
      this.reportLock(locked);
      // 上滑进度 0~1：驱动主视觉淡出 + 图片视差
      const p = this.data.heroH ? Math.min(1, Math.max(0, top / this.data.heroH)) : 0;
      if (Math.abs(p - (this._p || 0)) > 0.01) {
        this._p = p;
        this.setData({ heroP: p });
      }
    },

    onTouchStart() {
      this._dragging = true;
      this._startTop = this._lastTop || 0;
      this._startTime = Date.now();
    },

    // 手势结束：轻划或快速甩动即吸附收起 / 回弹全屏，不用划很长；到位后停在介绍顶部
    onTouchEnd() {
      this._dragging = false;
      if (this._snapping || !this.data.heroH) return;
      const top = this._lastTop || 0;
      const TH = this.data.heroH * 0.18;
      const dt = Date.now() - (this._startTime || Date.now());
      const dy = top - (this._startTop || 0);
      const v = dt > 0 ? dy / dt : 0; // px/ms，上滑为正

      // 已在介绍页：回落到顶部附近，或在交界区快速下拉，才恢复全屏；正文深处不干预
      if (this.data.collapsed) {
        const nearTop = top < this.data.heroH * 0.5;
        if (top < TH || (nearTop && v < -0.25)) {
          this._snapping = true;
          this.setData({ animating: true, scrollTop: 0, heroP: 0, collapsed: false });
          this.reportLock(true);
          setTimeout(() => { this._snapping = false; this.setData({ animating: false }); }, 300);
        }
        return;
      }

      this._snapping = true;
      this.setData({ animating: true });
      if (top > TH || v > 0.25) {
        // 收起：hero 完全让出，介绍区贴到视口顶部
        this.setData({ scrollTop: this.data.heroH, heroP: 1, collapsed: true });
        this.reportLock(false);
      } else {
        // 回弹：回到全屏轮播
        this.setData({ scrollTop: 0, heroP: 0, collapsed: false });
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

    // 点按小预览条：还原成全屏大图
    expandHero() {
      if (this._snapping || !this.data.collapsed) return;
      this._snapping = true;
      this.setData({ animating: true, scrollTop: 0, heroP: 0, collapsed: false });
      this.reportLock(true);
      setTimeout(() => { this._snapping = false; this.setData({ animating: false }); }, 300);
    },

    goWorks() { this.switchPane(1); },
    goContact() { this.switchPane(2); },
    goAbout() { wx.navigateTo({ url: '/pages/about/about' }); }
  }
});
