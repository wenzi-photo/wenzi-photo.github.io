// pages/gallery/gallery.js
const data = require('../../libs/data');
const app = getApp();

Page({
  data: {
    loading: true,
    cats: ['全部'],
    showCats: false,
    activeCat: '全部',
    all: [],
    list: []
  },

  onLoad() {
    this.load();
  },

  onShow() {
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

  onShareAppMessage() {
    return {
      title: '婚礼客片 · 蚊子婚礼跟拍',
      path: '/pages/gallery/gallery',
      imageUrl: 'https://wenzi-photo-d5g7d8v4ld307c0af-1307328963.tcloudbaseapp.com/work_photos/share.jpg'
    };
  }
});
