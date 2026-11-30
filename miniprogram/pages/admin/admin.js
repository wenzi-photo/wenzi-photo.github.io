// pages/admin/admin.js —— 小程序内编辑作品 / 套餐 / 简介
const data = require('../../libs/data');

const PWD = '8888';

Page({
  data: {
    ready: false,
    tab: 'works',
    site: null,
    saving: false,
    tips: ''
  },

  onLoad() {
    if (wx.getStorageSync('admin_ok') === PWD) {
      this.boot();
      return;
    }
    wx.showModal({
      title: '管理入口',
      editable: true,
      placeholderText: '输入口令',
      success: (r) => {
        if (r.confirm && String(r.content || '').trim() === PWD) {
          wx.setStorageSync('admin_ok', PWD);
          this.boot();
        } else {
          wx.showToast({ title: '口令不对', icon: 'none' });
          setTimeout(() => wx.navigateBack(), 700);
        }
      },
      fail: () => wx.navigateBack()
    });
  },

  async boot() {
    wx.showLoading({ title: '读取中', mask: true });
    try {
      let site = await data.getSite(true);
      if (!site || !site.works) site = data.buildDefaultSite();
      site = JSON.parse(JSON.stringify(site));
      site.packages = (site.packages || []).map((p) => Object.assign({}, p, {
        includesText: (p.includes || []).join(String.fromCharCode(10)),
        giftsText: (p.gifts || []).join(String.fromCharCode(10))
      }));
      this.setData({ site, ready: true });
    } catch (e) {
      console.error('[admin] 读取失败', e);
      this.setData({ site: data.buildDefaultSite(), ready: true });
    }
    wx.hideLoading();
  },

  onTab(e) {
    this.setData({ tab: e.currentTarget.dataset.t });
  },

  // 通用字段修改
  onField(e) {
    const path = e.currentTarget.dataset.path;
    const v = e.detail.value;
    this.setData({ ['site.' + path]: v });
  },

  // 套餐包含项 / 赠品：多行文本
  onLines(e) {
    const path = e.currentTarget.dataset.path;
    const raw = String(e.detail.value || '');
    const arr = raw.split('\n').map((x) => x.trim()).filter(Boolean);
    const patch = {};
    patch['site.' + path] = arr;
    if (path.indexOf('includes') > -1) patch['site.' + path.replace('includes', 'includesText')] = raw;
    if (path.indexOf('gifts') > -1) patch['site.' + path.replace('gifts', 'giftsText')] = raw;
    this.setData(patch);
  },

  onHot(e) {
    const i = e.currentTarget.dataset.i;
    const list = this.data.site.packages.map((p, k) => Object.assign({}, p, { hot: k === Number(i) }));
    this.setData({ 'site.packages': list });
  },

  onPickCover(e) {
    const wi = e.currentTarget.dataset.w;
    const url = e.currentTarget.dataset.url;
    this.setData({ ['site.works[' + wi + '].cover']: url });
    wx.showToast({ title: '封面已换', icon: 'none' });
  },

  async onAddPhoto(e) {
    const wi = e.currentTarget.dataset.w;
    const work = this.data.site.works[wi];
    wx.chooseMedia({
      count: 9,
      mediaType: ['image'],
      sizeType: ['compressed'],
      success: async (res) => {
        wx.showLoading({ title: '上传中', mask: true });
        try {
          const urls = [];
          for (let i = 0; i < res.tempFiles.length; i++) {
            const u = await data.uploadCover(res.tempFiles[i].tempFilePath, work.id + '_' + Date.now() + '_' + i);
            if (u) urls.push(u);
          }
          const photos = (work.photos || []).concat(urls);
          this.setData({
            ['site.works[' + wi + '].photos']: photos,
            ['site.works[' + wi + '].cover']: work.cover || urls[0] || ''
          });
          wx.hideLoading();
          wx.showToast({ title: '加了 ' + urls.length + ' 张', icon: 'none' });
        } catch (err) {
          console.error('[admin] 上传失败', err);
          wx.hideLoading();
          wx.showToast({ title: '上传失败', icon: 'none' });
        }
      }
    });
  },

  onRemovePhoto(e) {
    const wi = e.currentTarget.dataset.w;
    const pi = e.currentTarget.dataset.p;
    const work = this.data.site.works[wi];
    if ((work.photos || []).length <= 1) {
      wx.showToast({ title: '至少留一张', icon: 'none' });
      return;
    }
    wx.showModal({
      title: '删掉这张？',
      content: '只从作品集里移除，云上文件不动。',
      success: (r) => {
        if (!r.confirm) return;
        const photos = work.photos.slice();
        photos.splice(pi, 1);
        const next = { ['site.works[' + wi + '].photos']: photos };
        if (work.cover === work.photos[pi]) next['site.works[' + wi + '].cover'] = photos[0];
        this.setData(next);
      }
    });
  },

  onAddWork() {
    const list = this.data.site.works.slice();
    list.push({
      id: 'w' + Date.now(),
      title: '新作品',
      en: 'NEW WORK',
      cat: '婚礼',
      date: '',
      place: '',
      cover: '',
      photos: []
    });
    this.setData({ 'site.works': list });
    wx.showToast({ title: '加了一组，记得填内容', icon: 'none' });
  },

  onDelWork(e) {
    const wi = e.currentTarget.dataset.w;
    wx.showModal({
      title: '删掉这组作品？',
      success: (r) => {
        if (!r.confirm) return;
        const list = this.data.site.works.slice();
        list.splice(wi, 1);
        this.setData({ 'site.works': list });
      }
    });
  },

  async onSave() {
    if (this.data.saving) return;
    const site = JSON.parse(JSON.stringify(this.data.site));
    site.packages = (site.packages || []).map((p) => {
      delete p.includesText;
      delete p.giftsText;
      return p;
    });
    if (!site.works || !site.works.length) {
      wx.showToast({ title: '至少留一组作品', icon: 'none' });
      return;
    }
    this.setData({ saving: true });
    wx.showLoading({ title: '保存中', mask: true });
    try {
      await data.saveSite(site);
      wx.hideLoading();
      this.setData({ saving: false });
      wx.showModal({
        title: '已保存',
        content: '小程序里的内容马上就是新的，返回首页就能看到。',
        showCancel: false,
        confirmText: '好'
      });
    } catch (e) {
      console.error('[admin] 保存失败', e);
      wx.hideLoading();
      this.setData({ saving: false });
      wx.showToast({ title: '保存失败，检查网络', icon: 'none' });
    }
  }
});
