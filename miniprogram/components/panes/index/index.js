// components/panes/index —— 首页：单屏竖图自动轮播（手势透传给外层切换）
const data = require('../../../libs/data');

Component({
  options: { styleIsolation: 'apply-shared' },
  data: {
    profile: data.DEFAULT_PROFILE,
    slides: data.DEFAULT_SLIDES
  },

  lifetimes: {
    attached() {
      this.loadProfile();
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
        this.setData({ profile: p || {}, slides });
        if (p) wx.setNavigationBarTitle({ title: p.brand || '文子婚礼摄影' });
      } catch (e) {
        console.warn('[index] 简介读取失败', e);
      }
    },

    switchPane(index) {
      this.triggerEvent('switch-pane', { index });
    },
    goWorks() { this.switchPane(1); },
    goContact() { this.switchPane(2); },
    goAbout() { wx.navigateTo({ url: '/pages/about/about' }); }
  }
});
