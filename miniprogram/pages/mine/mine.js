// pages/mine/mine.js —— 个人中心（客户端 / 管理端双身份）
const data = require('../../libs/data');
const auth = require('../../libs/auth');
const nav = require('../../libs/swipe').swipe(4);

Page({
  data: {
    profile: {},
    isAdmin: false,
    leadCount: 0,
    swipeX: 0,
    swipeTransition: 'none'
  },

  onTouchStart: nav.onTouchStart,
  onTouchMove: nav.onTouchMove,
  onTouchEnd: nav.onTouchEnd,
  noop: nav.noop,

  async onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 4 });
    }
    const isAdmin = await auth.checkAdmin();
    this.setData({ isAdmin });
    this.load(isAdmin);
  },

  async load(isAdmin) {
    try {
      const p = await data.getProfile();
      this.setData({ profile: p || {} });
    } catch (e) {}
    if (!isAdmin) return;
    try {
      const leads = await data.listLeads();
      const marks = wx.getStorageSync('lead_marks') || {};
      this.setData({ leadCount: leads.filter((l) => !marks[l._code]).length });
    } catch (e) {}
  },

  goSelect() { wx.navigateTo({ url: '/pages/select/select' }); },
  goAbout() { wx.navigateTo({ url: '/pages/about/about' }); },
  goLeads() { wx.navigateTo({ url: '/pages/leads/leads' }); },
  goAdmin() { wx.navigateTo({ url: '/pages/admin/admin' }); },
  goDash() { wx.navigateTo({ url: '/pages/dash/dash' }); },

  copyWechat() {
    const wxid = (this.data.profile.wechat || 'AlangWenzi').trim();
    wx.setClipboardData({
      data: wxid,
      success: () => wx.showToast({ title: '微信号已复制，去微信粘贴添加', icon: 'none' })
    });
  },

  logout() {
    wx.showModal({
      title: '退出管理',
      content: '退出后这一页就只剩客户能看到的内容。',
      success: (r) => {
        if (!r.confirm) return;
        auth.clearAdmin();
        this.setData({ isAdmin: false, leadCount: 0 });
        wx.showToast({ title: '已退出', icon: 'none' });
      }
    });
  }
});
