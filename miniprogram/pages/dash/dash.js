const data = require('../../libs/data');
const auth = require('../../libs/auth');

Page({
  data: {
    profile: {}, newCount: 0, totalLeads: 0, workCount: 0, loading: true,
    statusH: 44
  },
  onLoad() {
    try {
      const sys = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
      this.setData({ statusH: sys.statusBarHeight || 44 });
    } catch (e) {}
    this.initAdmin();
  },
  async initAdmin() {
    const ok = await auth.checkAdmin();
    if (!ok) {
      wx.redirectTo({ url: '/pages/index/index' });
      return;
    }
    this.load();
  },
  onShow() {
    auth.checkAdmin().then((ok) => { if (ok) this.load(); });
  },
  async load() {
    try {
      const res = await Promise.all([
        data.getProfile(),
        data.getWorks(),
        data.listLeads().catch(() => [])
      ]);
      const marks = wx.getStorageSync('lead_marks') || {};
      const leads = res[2] || [];
      this.setData({
        profile: res[0] || {},
        workCount: (res[1] || []).length,
        totalLeads: leads.length,
        newCount: leads.filter(l => !marks[l._code]).length,
        loading: false
      });
    } catch (e) {
      console.log('dash load fail', e);
      this.setData({ loading: false });
    }
  },
  goLeads() { wx.navigateTo({ url: '/pages/leads/leads' }); },
  goWorks() { wx.navigateTo({ url: '/pages/admin/admin?tab=works' }); },
  goPackages() { wx.navigateTo({ url: '/pages/admin/admin?tab=pricing' }); },
  goProfile() { wx.navigateTo({ url: '/pages/admin/admin?tab=brand' }); },
  goHome() { wx.switchTab({ url: '/pages/index/index' }); },
  logout() {
    auth.clearAdmin();
    wx.showToast({ title: '\u5df2\u9000\u51fa\u7ba1\u7406', icon: 'none' });
    setTimeout(() => wx.switchTab({ url: '/pages/index/index' }), 700);
  }
});
