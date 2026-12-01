// pages/gallery/gallery.js
const data = require('../../libs/data');
const app = getApp();
const nav = require('../../libs/swipe').swipe(1);

// 作品牛小程序：AppID、分享页路径，以及兜底 H5 链接
const ZPN_APPID = 'wxc146ea0b70c7793d';
const ZPN_PATH = 'pages/share/index/index?share_id=57473cf0cfa34fef7386dec97990ab5f';
const ZPN_URL = 'https://m.zuopinniu.com/s/57473cf0cfa34fef7386dec97990ab5f';

Page({
  data: {
    loading: true,
    cats: ['全部'],
    showCats: false,
    activeCat: '全部',
    all: [],
    list: [],
    swipeX: 0,
    swipeTransition: 'none'
  },

  onTouchStart: nav.onTouchStart,
  onTouchMove: nav.onTouchMove,
  onTouchEnd: nav.onTouchEnd,
  noop: nav.noop,

  onLoad() {
    this.load();
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1 });
    }
    const cat = app.globalData.galleryCategory;
    if (cat) {
      app.globalData.galleryCategory = '';
      const has = this.data.cats.indexOf(cat) >= 0;
      this.setData({ activeCat: has ? cat : '全部' });
      this.apply();
    } else if (this._needReload) {
      this._needReload = false;
      this.load();
    }
  },

  onPullDownRefresh() {
    this.load(true).then(() => wx.stopPullDownRefresh());
  },

  async load(force) {
    this.setData({ loading: !force });
    try {
      const works = await data.getWorks(force);
      const covers = works.map((w) => w.cover).filter(Boolean);
      let map = {};
      if (covers.length) {
        const urls = await data.signPhotos(covers, 3600);
        covers.forEach((p, i) => { map[p] = urls[i]; });
      }
      const all = works.map((w) => ({
        work_id: w.work_id,
        title: w.title || '',
        en: w.en || '',
        category: w.category || '其他',
        location: w.location || '',
        shoot_date: w.shoot_date || '',
        desc: w.desc || '',
        cover_url: map[w.cover] || '',
        count: (w.photos || []).length
      }));

      const cats = ['全部'];
      all.forEach((w) => {
        if (w.category && cats.indexOf(w.category) < 0) cats.push(w.category);
      });

      this.setData({ all, cats, showCats: cats.length > 2, loading: false }, () => this.apply());
    } catch (e) {
      console.error('[gallery] 加载失败', e);
      this.setData({ loading: false });
    }
  },

  apply() {
    const { all, activeCat } = this.data;
    const list = activeCat === '全部' ? all : all.filter((w) => w.category === activeCat);
    this.setData({ list });
  },

  onCat(e) {
    const cat = e.currentTarget.dataset.cat;
    if (cat === this.data.activeCat) return;
    this.setData({ activeCat: cat }, () => this.apply());
  },

  goWork(e) {
    wx.navigateTo({ url: '/pages/album/album?id=' + e.currentTarget.dataset.id });
  },

  goContact() {
    wx.switchTab({ url: '/pages/contact/contact' });
  },

  goPricing() {
    wx.switchTab({ url: '/pages/pricing/pricing' });
  },

  openExternal() {
    wx.navigateToMiniProgram({
      appId: ZPN_APPID,
      path: ZPN_PATH,
      fail: () => {
        // 直跳失败（未发布/路径失效/被拦截）时，降级为复制链接引导打开
        wx.setClipboardData({
          data: ZPN_URL,
          success: () => {
            wx.showModal({
              title: '链接已复制',
              content: '回到微信聊天框，把链接粘贴发给任意对话，点开就能查看完整作品集。',
              showCancel: false,
              confirmText: '知道了'
            });
          }
        });
      }
    });
  },

  onShareAppMessage() {
    return {
      title: '婚礼客片 · WZ摄影',
      path: '/pages/gallery/gallery',
      imageUrl: 'https://wenzi-photo-d5g7d8v4ld307c0af-1307328963.tcloudbaseapp.com/work_photos/share.jpg'
    };
  }
});
