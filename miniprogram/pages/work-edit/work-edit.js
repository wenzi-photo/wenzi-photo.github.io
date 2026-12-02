// pages/work-edit/work-edit.js —— 单场作品编辑
const data = require('../../libs/data');

Page({
  data: {
    work: { id: '', title: '', en: '', cat: '出阁', date: '', place: '', cover: '', photos: [] },
    cats: ['出阁', '喜宴', '婚礼', '婚纱', '纪实', '人像'],
    saving: false,
    uploading: false,
    showCoverPicker: false,
    editingPhotos: false,
    dragIndex: -1,
    dragging: false,
    dragX: 0,
    dragY: 0
  },

  noop() {},

  onToggleEdit() {
    this.setData({ editingPhotos: !this.data.editingPhotos });
  },

  _measurePhotoCells() {
    this.createSelectorQuery().selectAll('.photo-cell').boundingClientRect((rects) => {
      if (!this._touch) return; // 拖拽已结束，丢弃迟到的测量结果
      this._rects = (rects || []).map((r) => ({
        left: r.left, top: r.top, right: r.right, bottom: r.bottom,
        centerX: r.left + r.width / 2, centerY: r.top + r.height / 2
      }));
    }).exec();
  },

  onPhotoTouchStart(e) {
    const p = Number(e.currentTarget.dataset.p);
    const t = e.touches[0];
    this._touch = { idx: p, cur: p, x: t.clientX, y: t.clientY, active: false, moved: false };
    if (this._longTimer) clearTimeout(this._longTimer);
    this._longTimer = setTimeout(() => {
      if (!this._touch) return;
      this._touch.active = true;
      this.setData({ dragIndex: p, dragging: true, dragX: 0, dragY: 0 });
      this._measurePhotoCells();
      if (wx.vibrateShort) wx.vibrateShort({ type: 'light' });
    }, 450);
  },

  onPhotoTouchMove(e) {
    if (!this._touch) return;
    const t = e.touches[0];
    // 还没进入拖拽：位移偏大视为页面滚动，取消长按计时，避免误触发拖拽
    if (!this._touch.active) {
      const dx0 = t.clientX - this._touch.x;
      const dy0 = t.clientY - this._touch.y;
      if (Math.abs(dx0) > 10 || Math.abs(dy0) > 10) {
        if (this._longTimer) { clearTimeout(this._longTimer); this._longTimer = null; }
        this._touch.moved = true;
      }
      return;
    }
    const touch = this._touch;
    const dx = t.clientX - touch.x;
    const dy = t.clientY - touch.y;
    const photos = (this.data.work.photos || []).slice();
    const cur = touch.cur;

    let target = -1;
    if (this._rects && this._rects.length > 1) {
      for (let i = 0; i < this._rects.length; i++) {
        const r = this._rects[i];
        if (t.clientX >= r.left && t.clientX <= r.right && t.clientY >= r.top && t.clientY <= r.bottom) {
          target = i; break;
        }
      }
    }

    if (target >= 0 && target !== cur) {
      const [item] = photos.splice(cur, 1);
      photos.splice(target, 0, item);
      touch.cur = target;
      touch.moved = true;
      touch.x = t.clientX;
      touch.y = t.clientY;
      this.setData({ 'work.photos': photos, dragIndex: target, dragX: 0, dragY: 0 });
      // 换位后格子位置已重排，下一帧重测矩形，避免后续命中按旧坐标错位
      wx.nextTick(() => this._measurePhotoCells());
    } else {
      this.setData({ dragX: dx, dragY: dy });
    }
  },

  onPhotoTouchEnd() {
    if (this._longTimer) { clearTimeout(this._longTimer); this._longTimer = null; }
    const touch = this._touch || {};
    this._moved = !!touch.active || !!touch.moved;
    this.setData({ dragIndex: -1, dragging: false, dragX: 0, dragY: 0 });
    this._touch = null;
    this._rects = null;
    if (touch.active) setTimeout(() => { this._moved = false; }, 300);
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
    if (this._moved) { this._moved = false; return; }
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
