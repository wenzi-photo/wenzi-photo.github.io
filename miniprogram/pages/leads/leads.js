const data = require('../../libs/data');
const auth = require('../../libs/auth');

function fmt(ts) {
  if (!ts) return '';
  const d = new Date(Number(ts));
  const p = n => (n < 10 ? '0' + n : '' + n);
  return (d.getMonth() + 1) + '\u6708' + d.getDate() + '\u65e5 ' + p(d.getHours()) + ':' + p(d.getMinutes());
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
      const list = rows.map(r => {
        const o = Object.assign({}, r);
        o.timeText = fmt(r.created_at || r._at);
        o.done = !!marks[r._code];
        o.statusText = o.done ? '\u5df2\u8054\u7cfb' : '\u5f85\u8054\u7cfb';
        return o;
      });
      this.setData({ list, loading: false, err: '' });
    } catch (e) {
      this.setData({ loading: false, err: '\u8bfb\u53d6\u5931\u8d25\uff0c\u68c0\u67e5\u7f51\u7edc\u540e\u91cd\u8bd5' });
    }
  },
  copyContact(e) {
    const v = e.currentTarget.dataset.v || '';
    if (!v) return;
    wx.setClipboardData({
      data: String(v),
      success: () => wx.showToast({ title: '\u5df2\u590d\u5236', icon: 'none' })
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
  goBack() { wx.navigateBack(); }
});
