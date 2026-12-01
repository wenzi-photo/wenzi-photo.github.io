// components/panes/contact —— 预约内容组件
const data = require('../../../libs/data');
const app = getApp();

Component({
  options: { styleIsolation: 'apply-shared' },
  data: {
    profile: data.DEFAULT_PROFILE,
    pkgNames: [],
    form: {
      name: '',
      contact: '',
      date: '',
      pkgIndex: 0,
      message: ''
    },
    submitting: false,
    done: false,
    summary: ''
  },

  lifetimes: {
    attached() {
      this.init();
    }
  },

  methods: {
    noop() {},

    switchPane(index) { this.triggerEvent('switch-pane', { index }); },
    goBack() { this.switchPane(1); },
    goMine() { this.switchPane(3); },

    refresh() {
      const want = app.globalData.bookingPackage;
      if (want && this.data.pkgNames.length) {
        app.globalData.bookingPackage = '';
        const i = this.data.pkgNames.indexOf(want);
        if (i >= 0) this.setData({ 'form.pkgIndex': i });
      }
    },

    async init() {
      try {
        const [profile, packages] = await Promise.all([data.getProfile(), data.getPackages()]);
        const pkgNames = packages.map((p) => p.name);
        this.setData({ profile, pkgNames });
        const want = app.globalData.bookingPackage;
        if (want) {
          app.globalData.bookingPackage = '';
          const i = pkgNames.indexOf(want);
          if (i >= 0) this.setData({ 'form.pkgIndex': i });
        }
      } catch (e) {
        console.warn('[contact] 初始化失败', e);
      }
    },

    onInput(e) {
      const field = e.currentTarget.dataset.field;
      this.setData({ ['form.' + field]: e.detail.value });
    },

    onDate(e) {
      this.setData({ 'form.date': e.detail.value });
    },

    onPkg(e) {
      this.setData({ 'form.pkgIndex': Number(e.detail.value) });
    },

    copyWechat() {
      const wxid = (this.data.profile.wechat || 'AlangWenzi').trim();
      wx.setClipboardData({
        data: wxid,
        success: () => wx.showToast({ title: '微信号已复制，去微信粘贴添加', icon: 'none' })
      });
    },

    async submit() {
      if (this.data.submitting) return;
      const f = this.data.form;
      const name = (f.name || '').trim();
      const contact = (f.contact || '').trim();
      if (!name) { wx.showToast({ title: '请填怎么称呼你', icon: 'none' }); return; }
      if (!contact) { wx.showToast({ title: '留个微信或手机号', icon: 'none' }); return; }

      this.setData({ submitting: true });
      wx.showLoading({ title: '提交中', mask: true });
      try {
        await data.addLead({
          name,
          contact,
          date: f.date || '',
          pkg: this.data.pkgNames[f.pkgIndex] || '',
          message: (f.message || '').trim(),
          source: 'miniprogram'
        });
        const pkg = this.data.pkgNames[f.pkgIndex] || '待定';
        const summary = '你好，我是' + name + '。婚期 ' + (f.date || '待定') +
          '，想了解' + pkg + '。我的联系方式：' + contact +
          ((f.message || '').trim() ? '。想说的：' + f.message.trim() : '。');
        wx.hideLoading();
        this.setData({ submitting: false, done: true, summary });
      } catch (e) {
        console.error('[contact] 提交失败', e);
        wx.hideLoading();
        this.setData({ submitting: false });
        wx.showToast({ title: '提交失败，可直接加微信', icon: 'none' });
      }
    },

    copySummary() {
      wx.setClipboardData({
        data: this.data.summary || '',
        success: () => wx.showToast({ title: '已复制，去对话里粘贴', icon: 'none' })
      });
    },

    resetForm() {
      this.setData({
        done: false,
        form: { name: '', contact: '', date: '', pkgIndex: 0, message: '' }
      });
    }
  }
});
