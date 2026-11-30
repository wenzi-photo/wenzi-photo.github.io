// pages/viewer/viewer.js
// 全屏看图 + 逐张打分。数据读写 libs/store，与选片网格页共享。
const store = require('../../libs/store');

Page({
  data: {
    photos: [],
    current: 0,
    cur: null,
    total: 0,
    threshold: 4
  },

  onLoad(query) {
    const s = store.state;
    if (!s.photos || !s.photos.length) {
      wx.showToast({ title: '照片还没加载好', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 800);
      return;
    }
    // 优先按编号定位，避免筛选后索引错位
    let idx = -1;
    const code = (query && query.code) || '';
    if (code) {
      s.photos.forEach((p, i) => { if (p.code === code) idx = i; });
    }
    if (idx < 0) idx = Number((query && query.index) || 0);
    if (isNaN(idx) || idx < 0 || idx >= s.photos.length) idx = 0;

    this.setData({
      photos: s.photos,
      current: idx,
      cur: s.photos[idx],
      total: s.photos.length,
      threshold: s.threshold
    });
    wx.setNavigationBarTitle({ title: s.title || '选片' });
  },

  onSwiperChange(e) {
    const i = e.detail.current;
    this.setData({ current: i, cur: this.data.photos[i] });
  },

  onStar(e) {
    const star = Number(e.currentTarget.dataset.star);
    const cur = this.data.cur;
    if (!cur) return;
    const next = cur.star === star ? 0 : star; // 再点同星取消
    store.setStar(cur.code, next);

    const patch = {};
    patch['photos[' + this.data.current + '].star'] = next;
    patch['cur.star'] = next;
    this.setData(patch);

    wx.vibrateShort({ type: 'light' });
  },

  onClose() {
    wx.navigateBack({ delta: 1 });
  },

  onShareAppMessage() {
    const s = store.state;
    return {
      title: (s.title || '婚礼选片') + ' · 选片',
      path: '/pages/select/select?event=' + s.eventId
    };
  }
});
