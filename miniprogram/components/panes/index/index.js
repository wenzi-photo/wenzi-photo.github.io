// components/panes/index —— 首页：单屏竖图自动轮播（手势透传给外层切换）
const data = require('../../../libs/data');

const CDN = 'https://wenzi-photo-d5g7d8v4ld307c0af-1307328963.tcloudbaseapp.com/work_photos/';
// 仅选用竖版优质客片，避免横图在竖屏首屏被裁切
const SLIDES = [CDN + 'C02.jpg', CDN + 'C03.jpg', CDN + 'D01.jpg', CDN + 'D02.jpg', CDN + 'D06.jpg'];

Component({
  options: { styleIsolation: 'apply-shared' },
  data: {
    profile: data.DEFAULT_PROFILE,
    slides: SLIDES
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
        this.setData({ profile: p || {} });
        if (p) wx.setNavigationBarTitle({ title: p.brand || 'WZ摄影' });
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
