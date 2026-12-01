// components/panes/index —— 首页：半屏轮播 + 下方简介内容
const data = require('../../../libs/data');

Component({
  options: { styleIsolation: 'apply-shared' },
  data: {
    profile: data.DEFAULT_PROFILE,
    slides: data.DEFAULT_SLIDES,
    heroH: 0,
    heroP: 0,
    bodyBg: '/images/bg-lawn.jpg'
  },

  lifetimes: {
    attached() {
      this.loadProfile();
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

    // 顶部轮播区锁定外层横滑；滚过 hero 后解锁，介绍区可右滑切作品页
    onScroll(e) {
      const top = (e.detail && e.detail.scrollTop) || 0;
      const locked = this.data.heroH ? top < this.data.heroH - 60 : true;
      this.reportLock(locked);
      // 上滑进度 0~1：驱动主视觉淡出 + 图片视差，像开屏解锁那样收起
      const p = this.data.heroH ? Math.min(1, Math.max(0, top / this.data.heroH)) : 0;
      if (Math.abs(p - (this._p || 0)) > 0.01) {
        this._p = p;
        this.setData({ heroP: p });
      }
    },

    reportLock(locked) {
      if (this._locked === locked) return;
      this._locked = locked;
      this.triggerEvent('swipe-lock', { locked });
    },

    switchPane(index) {
      this.triggerEvent('switch-pane', { index });
    },
    goWorks() { this.switchPane(1); },
    goContact() { this.switchPane(2); },
    goAbout() { wx.navigateTo({ url: '/pages/about/about' }); }
  }
});
