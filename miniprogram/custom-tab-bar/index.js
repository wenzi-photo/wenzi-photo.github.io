// custom-tab-bar/index.js —— 自定义底部导航栏
Component({
  data: {
    selected: 0,
    list: [
      { pagePath: '/pages/main/main', text: '首页', icon: '/images/tab-home.png', active: '/images/tab-home-on.png' },
      { pagePath: '/pages/gallery/gallery', text: '作品', icon: '/images/tab-works.png', active: '/images/tab-works-on.png' },
      { pagePath: '/pages/pricing/pricing', text: '套餐', icon: '/images/tab-price.png', active: '/images/tab-price-on.png' },
      { pagePath: '/pages/contact/contact', text: '预约', icon: '/images/tab-booking.png', active: '/images/tab-booking-on.png' },
      { pagePath: '/pages/mine/mine', text: '我的', icon: '/images/tab-mine.png', active: '/images/tab-mine-on.png' }
    ]
  },
  methods: {
    onTap(e) {
      const { path, index } = e.currentTarget.dataset;
      const i = Number(index);
      if (i === this.data.selected) return;
      // 宿主页（main）内直接切换 swiper；否则回落 switchTab 到对应壳页
      const page = getCurrentPages().pop();
      if (page && typeof page.switchPane === 'function') {
        page.switchPane(i);
        return;
      }
      wx.switchTab({ url: path });
    }
  }
});
