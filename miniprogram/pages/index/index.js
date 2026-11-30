// pages/index/index.js
Page({
  data: {
    eventId: ''
  },

  onLoad(query) {
    const q = query || {};
    const eventId = q.event || q.eventId || '';
    if (eventId) {
      wx.redirectTo({ url: '/pages/select/select?event=' + eventId });
    }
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
    return { title: '蚊子婚礼跟拍 · 选片', path: '/pages/index/index' };
  }
});
