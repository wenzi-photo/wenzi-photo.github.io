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
      this.reportLock(!this.data.collapsed);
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
      const heroHeight = winH && h ? winH - h : 0;
      // 收起态小图高度 ≈ 可用屏高的 1/3
      const miniH = heroHeight ? Math.round(heroHeight / 3) : Math.round(150 * winW / 750);
      this.setData({
        tabBarH: h,
        miniH,
        heroHeight,
        heroBoxH: heroHeight || 0
      });
    },

    // 按进度 0~1 刷新横幅高度与锁定状态
    _applyP(p) {
      const boxH = this.data.heroHeight
        ? Math.round(this.data.heroHeight * (1 - p) + this.data.miniH * p)
        : 0;
      this._p = p;
      this._boxH = boxH;
      this.reportLock(p < 0.98);
      this.setData({ heroP: p, heroBoxH: boxH });
    },

    // —— 横幅层手势：首屏触摸落在固定横幅上，跟随手指原位收缩 ——
    onHeroStart(e) {
      this._snapping = false;
      this._dragging = true;
      this._heroDir = null; // null 未定 / h 横滑归轮播 / v 竖滑驱动收缩
      this.setData({ animating: false });
      const t = (e.touches && e.touches[0]) || {};
      this._startY = t.clientY || 0;
      this._startX = t.clientX || 0;
      this._startP = this._p || 0;
      this._startTime = Date.now();
    },

    onHeroMove(e) {
      if (!this._dragging || this._snapping || !this.data.heroHeight) return;
      const t = (e.touches && e.touches[0]) || {};
      const Y = t.clientY || this._startY;
      const X = t.clientX || this._startX;
      const dx = X - this._startX;
      const dy = this._startY - Y; // 上滑为正
      // 方向锁定：横向位移占优则交给轮播，不触发收缩
      if (!this._heroDir) {
        if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 12) this._heroDir = 'h';
        else if (Math.abs(dy) > 12) this._heroDir = 'v';
      }
      if (this._heroDir === 'h') return;
      const range = Math.max(1, this.data.heroHeight - this.data.miniH);
      const SENS = 1.12; // 跟手灵敏度：略放大手指位移，收缩更跟手
      const p = Math.min(1, Math.max(0, this._startP + (dy / range) * SENS));
      this._applyP(p);
    },

    // 先挂过渡类，下一帧再切目标高度，保证收/展走平滑动画而不是瞬跳
    _toggle(fn) {
      this._snapping = true;
      this.setData({ animating: true });
      wx.nextTick(() => {
        fn();
        setTimeout(() => { this._snapping = false; this.setData({ animating: false }); }, 320);
      });
    },

    onHeroEnd() {
      this._dragging = false;
      if (this._snapping || !this.data.heroHeight) return;
      const p = this._p || 0;
      const dt = Date.now() - (this._startTime || Date.now());
      const v = dt > 0 ? p / (dt / 1000) : 0; // 粗略上滑速度 1/s

      this._toggle(() => {
        if (this.data.collapsed) {
          // 已在介绍态：下拉过半则还原，否则保持收起
          if (p < 0.5) this._expand(); else this._collapse();
        } else if (p > 0.4 || v > 0.3) {
          this._collapse();
        } else {
          this._expand();
        }
      });
    },

    _collapse() {
      this.setData({
        scrollTop: 0, heroP: 1, collapsed: true, heroBoxH: this.data.miniH
      });
      this.reportLock(false);
    },

    _expand() {
      this.setData({
        scrollTop: 0, heroP: 0, collapsed: false, heroBoxH: this.data.heroHeight
      });
      this.reportLock(true);
    },

    // 介绍区滚动：收起态下保持外层横滑解锁
    onScroll(e) {
      const top = (e.detail && e.detail.scrollTop) || 0;
      this._lastTop = top;
      if (this.data.collapsed) this.reportLock(false);
    },

    // —— 介绍区顶部下拉：收起态在内容顶部继续下拉，达到阈值还原成全屏 ——
    // 拖动过程不实时改横幅高度，避免滚动区反复重排造成乱跳
    onBodyStart(e) {
      if (!this.data.collapsed) return;
      const t = (e.touches && e.touches[0]) || {};
      this._bodyStartY = t.clientY || 0;
      this._bodyTop = (this._lastTop || 0) <= 0;
      this._bodyDy = 0;
      this._bodyDragging = true;
    },

    onBodyMove(e) {
      if (!this.data.collapsed || !this._bodyDragging || !this._bodyTop) return;
      const t = (e.touches && e.touches[0]) || {};
      const Y = t.clientY || this._bodyStartY;
      this._bodyDy = Y - this._bodyStartY; // 下拉为正
      if (this._bodyDy > 110) {
        this._bodyDragging = false;
        this._toggle(() => this._expand());
      }
    },

    onBodyEnd() {
      if (!this.data.collapsed || !this._bodyDragging) return;
      this._bodyDragging = false;
      if (this._bodyTop && (this._bodyDy || 0) > 80) this._toggle(() => this._expand());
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
      this._toggle(() => this._expand());
    },

    goWorks() { this.switchPane(1); },
    goContact() { this.switchPane(2); },
    goAbout() { wx.navigateTo({ url: '/pages/about/about' }); }
  }
});
