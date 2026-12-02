// pages/work-edit/work-edit.js —— 单场作品编辑
const data = require('../../libs/data');

Page({
  data: {
    work: { id: '', title: '', en: '', cat: '出阁', date: '', place: '', cover: '', photos: [] },
    cats: ['出阁', '喜宴', '婚礼', '婚纱', '纪实', '人像'],
    saving: false,
    uploading: false,
    showCoverPicker: false,
    editingPhotos: false
  },

  noop() {},

  onToggleEdit() {
    this.setData({ editingPhotos: !this.data.editingPhotos });
  },

  // 照片排序：dir -1 上一张 / +1 下一张
  onMovePhoto(e) {
    const p = Number(e.currentTarget.dataset.p);
    const dir = Number(e.currentTarget.dataset.dir);
    const photos = (this.data.work.photos || []).slice();
    const q = p + dir;
    if (q < 0 || q >= photos.length) return;
    const tmp = photos[p];
    photos[p] = photos[q];
    photos[q] = tmp;
    this.setData({ 'work.photos': photos });
  },

  onLoad() {
    const ctx = wx.getStorageSync('edit_ctx') || {};
    const w = (ctx.works || [])[ctx.index];
    if (!w) {
      wx.showToast({ title: '数据没读到', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 900);
      return;
    }
    this._ctx = ctx;
    const work = JSON.parse(JSON.stringify(w));
    if (!work.photos) work.photos = [];
    this.setData({ work });
  },

  onField(e) {
    const k = e.currentTarget.dataset.k;
    this.setData({ ['work.' + k]: e.detail.value });
  },

  onCat(e) {
    const i = Number(e.detail.value);
    this.setData({ 'work.cat': this.data.cats[i] });
  },

  setCover(url) {
    this.setData({ 'work.cover': url });
    wx.showToast({ title: '封面已换', icon: 'none' });
  },

  onCoverTap() {
    const photos = this.data.work.photos || [];
    if (!photos.length) {
      this.onAdd();
      return;
    }
    wx.showActionSheet({
      itemList: ['从已有照片里选封面', '上传新照片'],
      success: (r) => {
        if (r.tapIndex === 0) {
          this.setData({ showCoverPicker: true });
        } else {
          this.onAdd();
        }
      }
    });
  },

  closeCoverPicker() {
    this.setData({ showCoverPicker: false });
  },

  onPickCover(e) {
    const url = e.currentTarget.dataset.url;
    if (!url) return;
    this.setCover(url);
    this.setData({ showCoverPicker: false });
  },

  onPickPhoto(e) {
    const u = e.currentTarget.dataset.url;
    if (u) this.setCover(u);
  },

  onAdd() {
    if (this.data.uploading) return;
    wx.chooseMedia({
      count: 9,
      mediaType: ['image'],
      sizeType: ['original'],
      success: async (res) => {
        this.setData({ uploading: true });
        wx.showLoading({ title: '上传中', mask: true });
        try {
          const urls = [];
          for (let i = 0; i < res.tempFiles.length; i++) {
            const u = await data.uploadCover(
              res.tempFiles[i].tempFilePath,
              this.data.work.id + '_' + Date.now() + '_' + i
            );
            if (u) urls.push(u);
          }
          const photos = (this.data.work.photos || []).concat(urls);
          const patch = { 'work.photos': photos };
          if (!this.data.work.cover && photos.length) patch['work.cover'] = photos[0];
          this.setData(patch);
          wx.hideLoading();
          wx.showToast({ title: '加了 ' + urls.length + ' 张', icon: 'none' });
        } catch (err) {
          console.error('[work-edit] 上传失败', err);
          wx.hideLoading();
          wx.showToast({ title: '上传失败', icon: 'none' });
        }
        this.setData({ uploading: false });
      }
    });
  },

  onDelPhoto(e) {
    const p = Number(e.currentTarget.dataset.p);
    const photos = (this.data.work.photos || []).slice();
    if (photos.length <= 1) {
      wx.showToast({ title: '至少留一张', icon: 'none' });
      return;
    }
    wx.showModal({
      title: '删掉这张？',
      content: '只从作品集移除，云上的图不动。',
      success: (r) => {
        if (!r.confirm) return;
        const removed = photos[p];
        photos.splice(p, 1);
        const patch = { 'work.photos': photos };
        if (this.data.work.cover === removed) patch['work.cover'] = photos[0];
        this.setData(patch);
      }
    });
  },

  async onSave() {
    if (this.data.saving) return;
    const w = this.data.work;
    if (!w.title || !String(w.title).trim()) {
      wx.showToast({ title: '先填作品名', icon: 'none' });
      return;
    }
    if (!w.photos || !w.photos.length) {
      wx.showToast({ title: '至少放一张照片', icon: 'none' });
      return;
    }
    this.setData({ saving: true });
    wx.showLoading({ title: '保存中', mask: true });
    try {
      const ctx = this._ctx || {};
      const site = (await data.getSite(true)) || data.buildDefaultSite();
      const works = (ctx.works || site.works || []).slice();
      works[ctx.index] = w;
      site.works = works;
      await data.saveSite(site);
      wx.hideLoading();
      wx.setStorageSync('works_saved', Date.now());
      this.setData({ saving: false });
      wx.navigateBack();
    } catch (e) {
      console.error('[work-edit] 保存失败', e);
      wx.hideLoading();
      this.setData({ saving: false });
      wx.showToast({ title: '保存失败，检查网络', icon: 'none' });
    }
  },

  onDelete() {
    wx.showModal({
      title: '删掉这一场？',
      content: '客户作品集里就没有这一场了。',
      confirmColor: '#a8664a',
      success: async (r) => {
        if (!r.confirm) return;
        wx.showLoading({ title: '处理中', mask: true });
        try {
          const ctx = this._ctx || {};
          const site = (await data.getSite(true)) || data.buildDefaultSite();
          const works = (ctx.works || site.works || []).slice();
          if (works.length <= 1) {
            wx.hideLoading();
            wx.showToast({ title: '至少留一场', icon: 'none' });
            return;
          }
          works.splice(ctx.index, 1);
          site.works = works;
          await data.saveSite(site);
          wx.hideLoading();
          wx.setStorageSync('works_saved', Date.now());
          wx.navigateBack();
        } catch (e) {
          console.error('[work-edit] 删除失败', e);
          wx.hideLoading();
          wx.showToast({ title: '删除失败', icon: 'none' });
        }
      }
    });
  }
});
