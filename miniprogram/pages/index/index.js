// pages/index/index.js
const data = require('../../libs/data');

Page({
  data: {
    profile: data.DEFAULT_PROFILE,
    works: [],
    featured: null,
    loading: true,
    eventId: '',
    year: new Date().getFullYear()
  },

  onLoad() {
    this.loadAll();
  },

  onShow() {
    // 从别处返回时，若套餐被改过，轻量刷新
    if (this._loadedOnce) this.loadFeatured();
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

      this.setData({ profile, works: list, featured, loading: false });
      this._loadedOnce = true;
      wx.setNavigationBarTitle({ title: profile.brand || '蚊子 · 婚礼跟拍' });
    } catch (e) {
      console.error('[index] 加载失败', e);
      this.setData({ loading: false });
    }
  },

  async loadFeatured() {
    try {
      const packages = await data.getPackages(true);
      const featured = packages.filter((p) => p.popular)[0] || packages[0] || null;
      this.setData({ featured });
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
      title: '蚊子 · 婚礼跟拍｜¥2180 单机全程',
      path: '/pages/index/index',
      imageUrl: 'https://wenzi-photo-d5g7d8v4ld307c0af-1307328963.tcloudbaseapp.com/work_photos/share.jpg'
    };
  },

  onShareTimeline() {
    return { title: this.data.profile.brand + ' · ' + this.data.profile.slogan };
  }
});
