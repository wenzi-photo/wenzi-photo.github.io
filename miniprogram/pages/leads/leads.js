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
      const reads = wx.getStorageSync('lead_reads') || {};
      const list = rows.map(r => {
        const o = Object.assign({}, r);
        const code = r._code;
        o.timeText = fmt(r.created_at || r._at);
        o.done = !!marks[code];
        o.unread = !reads[code];
        o.statusText = o.done ? '已联系' : '待联系';
        o.open = false;
        return o;
      });
      this.setData({ list, loading: false, err: '' });
    } catch (e) {
      console.error('[leads] 读取失败', e);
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

  // 已联系 / 待联系（跟进状态）
  toggle(e) {
    const code = e.currentTarget.dataset.code;
    if (!code) return;
    const marks = wx.getStorageSync('lead_marks') || {};
    if (marks[code]) delete marks[code];
    else marks[code] = Date.now();
    wx.setStorageSync('lead_marks', marks);
    this.load();
  },

  // 已读 / 未读（通知状态）
  toggleRead(e) {
    const code = e.currentTarget.dataset.code;
    if (!code) return;
    const reads = wx.getStorageSync('lead_reads') || {};
    if (reads[code]) delete reads[code];
    else reads[code] = Date.now();
    wx.setStorageSync('lead_reads', reads);
    this.load();
  },

  indexOfCode(code) {
    return this.data.list.findIndex(it => it._code === code);
  },

  // —— 条目侧滑手势 ——
  onTouchStart(e) {
    const t = e.touches[0];
    this._drag = { code: e.currentTarget.dataset.code, sx: t.clientX, sy: t.clientY, x: 0, horizontal: false };
  },

  onTouchMove(e) {
    if (!this._drag) return;
    const t = e.touches[0];
    const dx = t.clientX - this._drag.sx;
    const dy = t.clientY - this._drag.sy;
    if (!this._drag.horizontal) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) this._drag.horizontal = true;
      else if (Math.abs(dy) > 8) { this._drag = null; return; }
    }
    this._drag.x = dx;
  },

  onTouchEnd() {
    const d = this._drag;
    this._drag = null;
    if (!d || !d.horizontal) return;
    const idx = this.indexOfCode(d.code);
    if (idx < 0) return;
    this.setData({ [`list[${idx}].open`]: d.x < -40 });
  },

  onCellTap(e) {
    const idx = this.indexOfCode(e.currentTarget.dataset.code);
    if (idx >= 0 && this.data.list[idx].open) {
      this.setData({ [`list[${idx}].open`]: false });
    }
  },

  onDelete(e) {
    const code = e.currentTarget.dataset.code;
    if (!code) return;
    wx.showModal({
      title: '删除预约',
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
          wx.showToast({ title: '已删除', icon: 'none' });
          this.load();
        } catch (err) {
          console.error('[leads] 删除失败', err);
          wx.hideLoading();
          const msg = (err && err.message) || '删除失败，检查网络或权限';
          wx.showToast({ title: msg.slice(0, 20), icon: 'none' });
        }
      }
    });
  },

  goBack() { wx.navigateBack(); }
});
