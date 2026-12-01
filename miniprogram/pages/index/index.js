// pages/index/index.js
const data = require('../../libs/data');
const auth = require('../../libs/auth');
const nav = require('../../libs/swipe').swipe(0);

Page({
  data: {
    profile: data.DEFAULT_PROFILE,
    works: [],
    featured: null,
    loading: true,
    eventId: '',
    isAdmin: false,
    heroImg: 'https://wenzi-photo-d5g7d8v4ld307c0af-1307328963.tcloudbaseapp.com/work_photos/share.jpg',
    slides: ['https://wenzi-photo-d5g7d8v4ld307c0af-1307328963.tcloudbaseapp.com/work_photos/share.jpg'],
    swipeX: 0,
    swipeTransition: 'none',
    year: new Date().getFullYear()
  },

  onTouchStart: nav.onTouchStart,
  onTouchMove: nav.onTouchMove,
  onTouchEnd: nav.onTouchEnd,
  noop: nav.noop,

  onLoad() {
    this.loadAll();
  },

  async onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 0 });
    }
    this.setData({ isAdmin: await auth.checkAdmin() });
    // 从别处返回时，若套餐被改过，轻量刷新
    if (this._loadedOnce) this.loadFeatured();
  },

  goDash() {
    wx.navigateTo({ url: '/pages/dash/dash' });
  },

  async loadAll() {
    try {
      const [profile, works, packages] = await Promise.all([
        data.getProfile(),
        data.getWorks(),
        data.getPackages()
      ]);

      const top = works.slice(0, 4);
      const covers = top.map((w) => w.cover).filter(Boolean);
      let coverMap = {};
      if (covers.length) {
        const urls = await data.signPhotos(covers, 3600);
        covers.forEach((p, i) => { coverMap[p] = urls[i]; });
      }

      const list = top.map((w) => ({
        work_id: w.work_id,
        title: w.title || '',
        en: w.en || '',
        category: w.category || '',
        location: w.location || '',
        cover_url: coverMap[w.cover] || ''
      }));

      const featured = packages.filter((p) => p.popular)[0] || packages[0] || null;

      const hero = profile.hero || this.data.heroImg;
      const slideSet = [];
      if (hero) slideSet.push(hero);
      list.forEach((w) => {
        if (w.cover_url && slideSet.indexOf(w.cover_url) < 0) slideSet.push(w.cover_url);
      });

      this.setData({ profile, works: list, featured, heroImg: hero, slides: slideSet.slice(0, 5), loading: false });
      this._loadedOnce = true;
      wx.setNavigationBarTitle({ title: profile.brand || 'WZ摄影' });
    } catch (e) {
      console.error('[index] 加载失败', e);
      this.setData({ loading: false });
    }
  },

  async loadFeatured() {
    try {
      const [packages, profile] = await Promise.all([data.getPackages(true), data.getProfile(true)]);
      const featured = packages.filter((p) => p.popular)[0] || packages[0] || null;
      this.setData({ featured, profile, heroImg: profile.hero || this.data.heroImg });
      if (profile) wx.setNavigationBarTitle({ title: profile.brand || 'WZ摄影' });
    } catch (e) { /* ignore */ }
  },

  goWorks(e) {
    const cat = (e.currentTarget.dataset.cat) || '';
    const app = getApp();
    app.globalData.galleryCategory = cat;
    wx.switchTab({ url: '/pages/gallery/gallery' });
  },

  goWork(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: '/pages/album/album?id=' + id });
  },

  goPricing() {
    wx.switchTab({ url: '/pages/pricing/pricing' });
  },

  goContact() {
    wx.switchTab({ url: '/pages/contact/contact' });
  },

  goAbout() {
    wx.navigateTo({ url: '/pages/about/about' });
  },

  onInput(e) {
    this.setData({ eventId: (e.detail.value || '').trim() });
  },

  onGo() {
    const id = this.data.eventId;
    if (!id) {
      wx.showToast({ title: '请输入场次编号', icon: 'none' });
      return;
    }
    wx.navigateTo({ url: '/pages/select/select?event=' + encodeURIComponent(id) });
  },

  onShareAppMessage() {
    return {
      title: 'WZ摄影｜婚礼跟拍',
      path: '/pages/index/index',
      imageUrl: 'https://wenzi-photo-d5g7d8v4ld307c0af-1307328963.tcloudbaseapp.com/work_photos/share.jpg'
    };
  },

  onShareTimeline() {
    return { title: this.data.profile.brand + ' · ' + this.data.profile.slogan };
  }
});
