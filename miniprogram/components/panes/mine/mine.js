// components/panes/mine —— 个人中心组件（客户端 / 管理端双身份）
const data = require('../../../libs/data');
const auth = require('../../../libs/auth');

Component({
  options: { styleIsolation: 'apply-shared' },
  data: {
    profile: {},
    isAdmin: false,
    leadCount: 0,
    editor: false,
    editBrand: '',
    editAvatar: '',
    saving: false
  },

  lifetimes: {
    attached() {
      this.refresh();
    }
  },

  pageLifetimes: {
    show() {
      this.refresh();
    }
  },

  methods: {
    noop() {},

    async refresh() {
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
        const reads = wx.getStorageSync('lead_reads') || {};
        this.setData({ leadCount: leads.filter((l) => !reads[l._code]).length });
      } catch (e) {}
    },

    switchPane(index) { this.triggerEvent('switch-pane', { index }); },

    // 客户「预约档期」：切到预约表单栏
    goBooking() { this.switchPane(2); },
    // 「关于作品」：切到作品集栏
    goWorks() { this.switchPane(1); },

    goSelect() { wx.navigateTo({ url: '/pages/select/select' }); },
    goAbout() { wx.navigateTo({ url: '/pages/about/about' }); },
    goLeads() { wx.navigateTo({ url: '/pages/leads/leads' }); },
    goAdmin() { wx.navigateTo({ url: '/pages/admin/admin?tab=brand' }); },
    goDash() { wx.navigateTo({ url: '/pages/dash/dash' }); },

    copyWechat() {
      const wxid = (this.data.profile.wechat || 'AlangWenzi').trim();
      wx.setClipboardData({
        data: wxid,
        success: () => wx.showToast({ title: '微信号已复制，去微信粘贴添加', icon: 'none' })
      });
    },

    // ===== 就地编辑（仅管理员） =====
    openEdit() {
      if (!this.data.isAdmin) return;
      this.setData({
        editor: true,
        editBrand: this.data.profile.brand || '',
        editAvatar: this.data.profile.avatar || ''
      });
    },
    closeEdit() {
      if (this.data.saving) return;
      this.setData({ editor: false });
    },
    onEditBrand(e) {
      this.setData({ editBrand: e.detail.value });
    },
    chooseAvatar() {
      wx.chooseMedia({
        count: 1,
        mediaType: ['image'],
        sourceType: ['album', 'camera'],
        sizeType: ['original', 'compressed'],
        success: async (res) => {
          const temp = res.tempFiles[0].tempFilePath;
          wx.showLoading({ title: '上传中', mask: true });
          try {
            const url = await data.uploadCover(temp, 'avatar_' + Date.now());
            this.setData({ editAvatar: url });
            wx.hideLoading();
          } catch (err) {
            console.error('[mine] 头像上传失败', err);
            wx.hideLoading();
            wx.showToast({ title: '上传失败，可稍后再试', icon: 'none' });
          }
        }
      });
    },
    async saveEdit() {
      if (this.data.saving) return;
      const brand = (this.data.editBrand || '').trim();
      if (!brand) { wx.showToast({ title: '名称不能为空', icon: 'none' }); return; }
      this.setData({ saving: true });
      wx.showLoading({ title: '保存中', mask: true });
      try {
        const site = (await data.getSite(true)) || data.buildDefaultSite();
        site.brand = brand;
        if (this.data.editAvatar) site.avatar = this.data.editAvatar;
        await data.saveSite(site);
        const p = await data.getProfile(true);
        this.setData({ profile: p || {}, editor: false, saving: false });
        wx.hideLoading();
        wx.showToast({ title: '已保存', icon: 'none' });
      } catch (e) {
        console.error('[mine] 保存失败', e);
        wx.hideLoading();
        this.setData({ saving: false });
        wx.showToast({ title: '保存失败，检查网络', icon: 'none' });
      }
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
  }
});
