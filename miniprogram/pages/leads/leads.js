const data = require('../../libs/data');
const auth = require('../../libs/auth');

function fmt(ts) {
  if (!ts) return '';
  const d = new Date(Number(ts));
  const p = n => (n < 10 ? '0' + n : '' + n);
  return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + p(d.getHours()) + ':' + p(d.getMinutes());
}

Page({
  data: { list: [], loading: true, err: '' },
  onShow() { this.checkAuth(); },

  async checkAuth() {
    const ok = await auth.checkAdmin();
    if (!ok) {
      wx.redirectTo({ url: '/pages/index/index' });
      return;
    }
    this.load();
  },

  async load() {
    try {
      const rows = await data.listLeads();
      const marks = wx.getStorageSync('lead_marks') || {};
      // 进入本页即视为已读，回“我的”后未读角标自动消除
      const reads = wx.getStorageSync('lead_reads') || {};
      let touched = false;
      const list = rows.map(r => {
        const o = Object.assign({}, r);
        o.timeText = fmt(r.created_at || r._at);
        o.done = !!marks[r._code];
        o.unread = !reads[r._code];
        o.statusText = o.done ? '已联系' : '待联系';
        if (!reads[r._code]) { reads[r._code] = Date.now(); touched = true; }
        return o;
      });
      if (touched) wx.setStorageSync('lead_reads', reads);
      this.setData({ list, loading: false, err: '' });
    } catch (e) {
      this.setData({ loading: false, err: '读取失败，检查网络后重试' });
    }
  },

  copyContact(e) {
    const v = e.currentTarget.dataset.v || '';
    if (!v) return;
    wx.setClipboardData({
      data: String(v),
      success: () => wx.showToast({ title: '已复制', icon: 'none' })
    });
  },

  toggle(e) {
    const code = e.currentTarget.dataset.code;
    if (!code) return;
    const marks = wx.getStorageSync('lead_marks') || {};
    if (marks[code]) delete marks[code];
    else marks[code] = Date.now();
    wx.setStorageSync('lead_marks', marks);
    this.load();
  },

  onDelete(e) {
    const code = e.currentTarget.dataset.code;
    if (!code) return;
    wx.showModal({
      title: '删除线索',
      content: '删除后不可恢复，确定删除这条预约吗？',
      success: async (r) => {
        if (!r.confirm) return;
        wx.showLoading({ title: '删除中', mask: true });
        try {
          await data.deleteLead(code);
          const marks = wx.getStorageSync('lead_marks') || {};
          const reads = wx.getStorageSync('lead_reads') || {};
          delete marks[code]; delete reads[code];
          wx.setStorageSync('lead_marks', marks);
          wx.setStorageSync('lead_reads', reads);
          wx.hideLoading();
          this.load();
        } catch (err) {
          console.error('[leads] 删除失败', err);
          wx.hideLoading();
          wx.showToast({ title: '删除失败，检查网络', icon: 'none' });
        }
      }
    });
  },

  goBack() { wx.navigateBack(); }
});
