// custom-tab-bar/index.js —— 自定义底部导航栏
Component({
  data: {
    selected: 0,
    list: [
      { pagePath: '/pages/index/index', text: '首页', icon: '/images/tab-home.png', active: '/images/tab-home-on.png' },
      { pagePath: '/pages/gallery/gallery', text: '作品', icon: '/images/tab-works.png', active: '/images/tab-works-on.png' },
      { pagePath: '/pages/pricing/pricing', text: '套餐', icon: '/images/tab-price.png', active: '/images/tab-price-on.png' },
      { pagePath: '/pages/contact/contact', text: '预约', icon: '/images/tab-booking.png', active: '/images/tab-booking-on.png' },
      { pagePath: '/pages/mine/mine', text: '我的', icon: '/images/tab-mine.png', active: '/images/tab-mine-on.png' }
    ]
  },
  methods: {
    onTap(e) {
      const { path, index } = e.currentTarget.dataset;
      if (Number(index) === this.data.selected) return;
      wx.switchTab({ url: path });
    }
  }
});
