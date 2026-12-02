// custom-tab-bar/index.js —— 自定义底部导航栏
Component({
  data: {
    selected: 0,
    visible: true,
    list: [
      { pagePath: '/pages/main/main', text: '首页', icon: '/images/tab-home.png', active: '/images/tab-home-on.png' },
      { pagePath: '/pages/gallery/gallery', text: '作品', icon: '/images/tab-works.png', active: '/images/tab-works-on.png' },
      { pagePath: '/pages/contact/contact', text: '预约', icon: '/images/tab-booking.png', active: '/images/tab-booking-on.png' },
      { pagePath: '/pages/mine/mine', text: '我的', icon: '/images/tab-mine.png', active: '/images/tab-mine-on.png' }
    ]
  },

  lifetimes: {
    // 实测导航栏实际高度（px）写入全局，供各页避让，避免写死 rpx 在不同机型上偏差
    ready() {
      wx.nextTick(() => {
        wx.createSelectorQuery().in(this).select('.tab-bar').boundingClientRect((r) => {
          if (r && r.height) {
            const app = getApp();
            if (app && app.globalData) app.globalData.tabBarH = r.height;
          }
        }).exec();
      });
    }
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
