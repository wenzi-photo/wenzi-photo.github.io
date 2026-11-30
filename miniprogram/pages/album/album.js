// pages/album/album.js
const data = require('../../libs/data');

Page({
  data: {
    loading: true,
    work: null,
    urls: [],
    errMsg: ''
  },

  onLoad(query) {
    const id = (query && query.id) || '';
    if (!id) {
      this.setData({ loading: false, errMsg: '缺少作品编号' });
      return;
    }
    this.load(id);
  },

  async load(id) {
    try {
      const work = await data.getWork(id);
      if (!work) {
        this.setData({ loading: false, errMsg: '这套作品不在了' });
        return;
      }
      const paths = (work.photos || []).filter(Boolean);
      const urls = await data.signPhotos(paths, 3600);
      this.setData({
        work: {
          title: work.title || '',
          en: work.en || '',
          category: work.category || '',
          location: work.location || '',
          shoot_date: work.shoot_date || '',
          desc: work.desc || ''
        },
        urls,
        loading: false
      });
      wx.setNavigationBarTitle({ title: work.title || '作品' });
    } catch (e) {
      console.error('[album] 加载失败', e);
      this.setData({ loading: false, errMsg: '加载失败，请稍后再试' });
    }
  },

  onPreview(e) {
    const cur = e.currentTarget.dataset.url;
    if (!cur) return;
    wx.previewImage({ current: cur, urls: this.data.urls.filter(Boolean) });
  },

  goContact() {
    wx.switchTab({ url: '/pages/contact/contact' });
  },

  onShareAppMessage() {
    const w = this.data.work || {};
    return { title: w.title || '作品 · 蚊子婚礼跟拍', path: '/pages/gallery/gallery' };
  }
});
