// pages/admin/admin.js —— 小程序内编辑作品 / 套餐 / 简介
const data = require('../../libs/data');
const auth = require('../../libs/auth');

Page({
  data: {
    ready: false,
    tab: 'works',
    site: null,
    saving: false,
    dirty: false,
    uploading: false,
    tips: '',
    openPkg: -1,
    openid: '',
    openidDbg: '',
    admins: [],
    newAdminOid: '',
    showWorkPicker: false,
    workImages: [],
    dragIndex: -1,
    dragDy: 0,
    dragging: false
  },

  noop() {},

  // 标记有未保存修改；保存成功后清除
  _markDirty() {
    if (!this.data.dirty) this.setData({ dirty: true });
  },

  // 上传防重锁：进行中再次点击直接忽略
  _beginUpload() {
    if (this.data.uploading) return false;
    this.setData({ uploading: true });
    return true;
  },

  _endUpload() {
    this.setData({ uploading: false });
  },

  async onLoad(query) {
    this._tab = (query && query.tab) || 'works';
    const ok = await auth.checkAdmin();
    if (ok) {
      this.boot();
      return;
    }
    this.deny();
  },

  // 非白名单（非管理者 / 开发者）：不提供口令入口，提示后退回上一页
  deny() {
    wx.showModal({
      title: '无权限',
      content: '该入口仅管理员可用。',
      showCancel: false,
      confirmText: '返回',
      success: () => {
        wx.navigateBack({
          fail: () => wx.reLaunch({ url: '/pages/main/main' })
        });
      },
      fail: () => wx.reLaunch({ url: '/pages/main/main' })
    });
  },

  async boot() {
    wx.showLoading({ title: '读取中', mask: true });
    try {
      let site = await data.getSite(true);
      if (!site || !site.works) site = data.buildDefaultSite();
      site = JSON.parse(JSON.stringify(site));
      // 旧版云端缺预约文案字段时，补默认值，后台输入框不空白
      ['contactTitle', 'contactSub', 'contactOnlineT', 'contactWxT', 'notice'].forEach((k) => {
        if (site[k] === undefined || site[k] === null) site[k] = data.DEFAULT_PROFILE[k];
      });
      site.heroSlides = Array.isArray(site.heroSlides) ? site.heroSlides : [];
      // 后台轮播网格同样补签，避免历史对象路径在后台裂图
      if (site.heroSlides.length) {
        try {
          const signed = await data.signPhotos(site.heroSlides, 86400 * 365 * 3);
          site.heroSlides = signed.filter(Boolean);
        } catch (e) {
          site.heroSlides = [];
        }
      }
      site.packages = (site.packages || []).map((p, i) => Object.assign({}, p, {
        _key: p._key || ('p_' + Date.now() + '_' + i),
        includesText: (p.includes || []).join(String.fromCharCode(10)),
        giftsText: (p.gifts || []).join(String.fromCharCode(10))
      }));
      site.servicesText = (site.services || []).join(String.fromCharCode(10));
      site.equipmentText = (site.equipment || []).join(String.fromCharCode(10));
      if (!site.process || !site.process.length) {
        site.process = [
          { t: '沟通', d: '提前聊一次，确认流程、场地、在意的人和必须拍到的画面。' },
          { t: '拍摄', d: '当天从早妆跟到散场，不干预流程，只在对的位置等。' },
          { t: '交付', d: '7 个工作日内出预览，线上选片，选完 15 天内交付精修原图。' }
        ];
      }
      if (site.avatar && !/^https?:\/\//.test(site.avatar)) {
        const sa = await data.signPhotos([site.avatar], 86400 * 365 * 3);
        site.avatar = (sa && sa[0]) || '';
      }
      if (site.bodyBg && !/^https?:\/\//.test(site.bodyBg)) {
        const sb = await data.signPhotos([site.bodyBg], 86400 * 365 * 3);
        site.bodyBg = (sb && sb[0]) || '';
      }
      // 套餐封面 / 整页海报图同样补签，避免后台预览裂图
      if (Array.isArray(site.packages) && site.packages.length) {
        const refs = [];
        site.packages.forEach((pk) => {
          if (pk.cover) refs.push(pk.cover);
          if (pk.poster) refs.push(pk.poster);
        });
        if (refs.length) {
          const signed = await data.signPhotos(refs, 86400 * 365 * 3);
          const remap = {};
          refs.forEach((r, i) => { remap[r] = signed[i] || r; });
          site.packages = site.packages.map((pk) => Object.assign({}, pk, {
            cover: remap[pk.cover] || pk.cover,
            poster: remap[pk.poster] || pk.poster
          }));
        }
      }
      // 作品页两张入口卡片缩略图补签
      const entryRefs = ['entryPricingImg', 'entryWorksImg'].filter((k) => site[k] && !/^https?:\/\//.test(site[k]));
      if (entryRefs.length) {
        const signed = await data.signPhotos(entryRefs.map((k) => site[k]), 86400 * 365 * 3);
        entryRefs.forEach((k, i) => { site[k] = signed[i] || site[k]; });
      }
      const openid = await auth.getOpenid();
      const admins = await auth.getAdmins();
      this.setData({ site, ready: true, tab: this._tab || 'works', openid, admins, openidDbg: auth.getOpenidDbg() });
    } catch (e) {
      console.error('[admin] 读取失败', e);
      this.setData({ site: data.buildDefaultSite(), ready: true });
    }
    wx.hideLoading();
  },

  onShow() {
    if (!this.data.ready) return;
    if (wx.getStorageSync('works_saved')) {
      wx.removeStorageSync('works_saved');
      data.getSite(true).then((site) => {
        if (site && site.works) this.setData({ 'site.works': site.works });
      }).catch(() => {});
    }
  },

  onTab(e) {
    this.setData({ tab: e.currentTarget.dataset.t });
  },

  // 通用字段修改
  onField(e) {
    const path = e.currentTarget.dataset.path;
    const v = e.detail.value;
    this.setData({ ['site.' + path]: v });
    this._markDirty();
  },

  // 套餐包含项 / 赠品：多行文本
  onLines(e) {
    const path = e.currentTarget.dataset.path;
    const raw = String(e.detail.value || '');
    const arr = raw.split('\n').map((x) => x.trim()).filter(Boolean);
    const patch = {};
    patch['site.' + path] = arr;
    patch['site.' + path + 'Text'] = raw;
    this.setData(patch);
    this._markDirty();
  },

  onHot(e) {
    const i = e.currentTarget.dataset.i;
    const list = this.data.site.packages.map((p, k) => Object.assign({}, p, { hot: k === Number(i) }));
    this.setData({ 'site.packages': list });
    this._markDirty();
  },

  onTogglePkg(e) {
    const i = Number(e.currentTarget.dataset.i);
    this.setData({ openPkg: this.data.openPkg === i ? -1 : i });
  },

  // 通用图片上传：统一防重锁、loading、失败提示；onDone(url) 返回 false 表示未采纳
  async _uploadOne(namePrefix, onDone) {
    if (!this._beginUpload()) {
      wx.showToast({ title: '上传中，请稍候', icon: 'none' });
      return;
    }
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType: ['original', 'compressed'],
      success: async (res) => {
        const temp = res.tempFiles[0].tempFilePath;
        wx.showLoading({ title: '上传中', mask: true });
        try {
          const url = await data.uploadCover(temp, namePrefix + '_' + Date.now());
          const adopted = onDone(url);
          if (adopted !== false) this._markDirty();
          wx.hideLoading();
        } catch (err) {
          console.error('[admin] 上传失败', err);
          wx.hideLoading();
          wx.showToast({ title: '上传失败，可稍后再试', icon: 'none' });
        } finally {
          this._endUpload();
        }
      },
      fail: () => this._endUpload()
    });
  },

  onPkgCover(e) {
    const pi = Number(e.currentTarget.dataset.i);
    this._uploadOne('pkg', (url) => {
      const list = this.data.site.packages.slice();
      list[pi] = Object.assign({}, list[pi], { cover: url });
      this.setData({ 'site.packages': list });
    });
  },

  onPkgPoster(e) {
    const pi = Number(e.currentTarget.dataset.i);
    this._uploadOne('pkg-poster', (url) => {
      const list = this.data.site.packages.slice();
      list[pi] = Object.assign({}, list[pi], { poster: url });
      this.setData({ 'site.packages': list });
    });
  },

  onRemovePkgPoster(e) {
    const pi = Number(e.currentTarget.dataset.i);
    const list = this.data.site.packages.slice();
    list[pi] = Object.assign({}, list[pi], { poster: '' });
    this.setData({ 'site.packages': list });
    this._markDirty();
  },

  onAvatar() {
    this._uploadOne('avatar', (url) => this.setData({ 'site.avatar': url }));
  },

  onBodyBg() {
    this._uploadOne('bodybg', (url) => this.setData({ 'site.bodyBg': url }));
  },

  onEntryPricing() {
    this._uploadOne('entry-pricing', (url) => this.setData({ 'site.entryPricingImg': url }));
  },

  // ===== 首页轮播图 =====
  _pushSlide(url) {
    if (!url) return false;
    const list = (this.data.site.heroSlides || []).slice();
    if (list.indexOf(url) >= 0) {
      wx.showToast({ title: '这张已在首页', icon: 'none' });
      return false;
    }
    if (list.length >= 6) {
      wx.showToast({ title: '首页轮播最多 6 张', icon: 'none' });
      return false;
    }
    list.push(url);
    this.setData({ 'site.heroSlides': list, showWorkPicker: false });
    this._markDirty();
    wx.showToast({ title: '已加入首页轮播', icon: 'none' });
    return true;
  },

  onHeroSlideUpload() {
    this._uploadOne('hero', (url) => this._pushSlide(url));
  },

  onRemoveHeroSlide(e) {
    const i = Number(e.currentTarget.dataset.i);
    const list = (this.data.site.heroSlides || []).slice();
    list.splice(i, 1);
    this._syncSlideSelection(list);
    this.setData({ 'site.heroSlides': list });
    this._markDirty();
  },

  onRemoveHeroSlideByUrl(e) {
    const url = e.currentTarget.dataset.url;
    const list = (this.data.site.heroSlides || []).slice().filter((u) => u !== url);
    this._syncSlideSelection(list);
    this.setData({ 'site.heroSlides': list });
    this._markDirty();
  },

  // 轮播图变动后，同步弹层内作品图的勾选态
  _syncSlideSelection(list) {
    const workImages = this.data.workImages.map((im) =>
      Object.assign({}, im, { selected: list.indexOf(im.url) >= 0 })
    );
    this.setData({ workImages });
  },

  onPickWorkImage() {
    const works = this.data.site.works || [];
    const slides = this.data.site.heroSlides || [];
    const seen = {};
    const images = [];
    works.forEach((w) => {
      [w.cover].concat(w.photos || []).forEach((u) => {
        if (u && !seen[u]) {
          seen[u] = true;
          images.push({ url: u, title: w.title || '', selected: slides.indexOf(u) >= 0 });
        }
      });
    });
    this.setData({ workImages: images, showWorkPicker: true });
  },

  closeWorkPicker() {
    this.setData({ showWorkPicker: false });
  },

  onChooseWorkImage(e) {
    const url = e.currentTarget.dataset.url;
    const list = (this.data.site.heroSlides || []).slice();
    const idx = list.indexOf(url);
    if (idx >= 0) {
      list.splice(idx, 1);
    } else {
      if (list.length >= 6) { wx.showToast({ title: '首页轮播最多 6 张', icon: 'none' }); return; }
      list.push(url);
    }
    const selected = list.indexOf(url) >= 0;
    const workImages = this.data.workImages.map((im) =>
      im.url === url ? Object.assign({}, im, { selected }) : im
    );
    this.setData({ 'site.heroSlides': list, workImages });
    this._markDirty();
  },

  onQr() {
    this._uploadOne('qr', (url) => this.setData({ 'site.qr': url }));
  },

  onNewAdminOid(e) {
    this.setData({ newAdminOid: e.detail.value });
  },

  // 按编号手动添加管理员（对方把自己的编号报过来后粘贴）
  async onAddAdminByInput() {
    const oi = String(this.data.newAdminOid || '').trim();
    if (!oi) { wx.showToast({ title: '先粘贴编号', icon: 'none' }); return; }
    if (!auth.isOpenid(oi)) { wx.showToast({ title: '这不是微信编号（编号以 o 开头）', icon: 'none' }); return; }
    const admins = (this.data.admins || []).slice();
    if (admins.indexOf(oi) >= 0) { wx.showToast({ title: '已是管理员', icon: 'none' }); return; }
    admins.push(oi);
    wx.showLoading({ title: '保存中', mask: true });
    try {
      const list = await data.setAdmins(admins);
      this.setData({ admins: list, newAdminOid: '' });
      wx.hideLoading();
      wx.showToast({ title: '已添加', icon: 'none' });
    } catch (e) {
      console.error('[admin] 添加管理员失败', e);
      wx.hideLoading();
      wx.showToast({ title: '保存失败', icon: 'none' });
    }
  },

  // 把当前微信加入管理员白名单
  async onAddCurrentAdmin() {
    const openid = this.data.openid;
    if (!openid) { wx.showToast({ title: '未取到微信标识', icon: 'none' }); return; }
    const admins = (this.data.admins || []).slice();
    if (admins.indexOf(openid) >= 0) { wx.showToast({ title: '已是管理员', icon: 'none' }); return; }
    admins.push(openid);
    wx.showLoading({ title: '保存中', mask: true });
    try {
      const list = await data.setAdmins(admins);
      this.setData({ admins: list });
      wx.hideLoading();
      wx.showToast({ title: '已添加', icon: 'none' });
    } catch (e) {
      console.error('[admin] 添加管理员失败', e);
      wx.hideLoading();
      wx.showToast({ title: '保存失败', icon: 'none' });
    }
  },

  onDelAdmin(e) {
    const oi = e.currentTarget.dataset.oi;
    const admins = (this.data.admins || []).slice();
    if (admins.length <= 1) { wx.showToast({ title: '至少留一名管理员', icon: 'none' }); return; }
    wx.showModal({
      title: '移出管理员？',
      content: '该微信将不能再进入后台。',
      confirmColor: '#a8664a',
      success: (r) => {
        if (!r.confirm) return;
        const next = admins.filter((x) => x !== oi);
        wx.showLoading({ title: '保存中', mask: true });
        data.setAdmins(next).then((list) => {
          wx.hideLoading();
          this.setData({ admins: list });
          wx.showToast({ title: '已移出', icon: 'none' });
        }).catch((err) => {
          console.error('[admin] 移出管理员失败', err);
          wx.hideLoading();
          wx.showToast({ title: '保存失败', icon: 'none' });
        });
      }
    });
  },

  copyOpenid() {
    if (!this.data.openid) return;
    wx.setClipboardData({ data: this.data.openid, success: () => wx.showToast({ title: '编号已复制', icon: 'none' }) });
  },

  onDelPkg(e) {
    const pi = Number(e.currentTarget.dataset.i);
    const list = (this.data.site.packages || []).slice();
    if (list.length <= 1) {
      wx.showToast({ title: '至少留一档套餐', icon: 'none' });
      return;
    }
    wx.showModal({
      title: '删掉这一档？',
      content: '客户那边就看不到这一档了。',
      confirmColor: '#a8664a',
      success: (r) => {
        if (!r.confirm) return;
        list.splice(pi, 1);
        if (!list.some((x) => x.hot || x.popular)) list[0].hot = true;
        this.setData({ 'site.packages': list, openPkg: this.data.openPkg >= list.length ? -1 : this.data.openPkg });
        this._markDirty();
      }
    });
  },

  // ===== 作品长按拖拽排序（单列相邻交换，按卡片中点判定，避免固定行高在作品多时错位） =====
  _measureWorkCards() {
    this.createSelectorQuery().selectAll('.wcard').boundingClientRect((rects) => {
      this._rects = (rects || []).map((r) => ({
        top: r.top,
        height: r.height,
        center: r.top + r.height / 2
      }));
    }).exec();
  },

  onWorkTouchStart(e) {
    const idx = Number(e.currentTarget.dataset.i);
    const t = e.touches[0];
    this._touch = { idx, cur: idx, y: t.clientY, active: false, moved: false };
    if (this._longTimer) clearTimeout(this._longTimer);
    this._longTimer = setTimeout(() => {
      if (!this._touch) return;
      this._touch.active = true;
      this.setData({ dragIndex: idx, dragging: true, dragDy: 0 });
      this._measureWorkCards();
      if (wx.vibrateShort) wx.vibrateShort({ type: 'light' });
    }, 450);
  },

  onWorkTouchMove(e) {
    if (!this._touch || !this._touch.active) return;
    const t = e.touches[0];
    const touch = this._touch;
    const dy = t.clientY - touch.y;
    const list = (this.data.site.works || []).slice();
    const cur = touch.cur;
    if (!this._rects || this._rects.length < 2 || list.length < 2) {
      this.setData({ dragDy: dy });
      return;
    }
    const rects = this._rects;
    const self = rects[cur];
    if (!self) { this.setData({ dragDy: dy }); return; }

    // 被拖卡片跟随手指后的视觉中心；只与上/下相邻卡片比较中点，越过才交换一位
    const center = self.center + dy;
    let target = -1;
    if (dy > 0 && cur + 1 < list.length) {
      const next = rects[cur + 1];
      if (next && center > next.center) target = cur + 1;
    } else if (dy < 0 && cur - 1 >= 0) {
      const prev = rects[cur - 1];
      if (prev && center < prev.center) target = cur - 1;
    }

    if (target >= 0) {
      const [item] = list.splice(cur, 1);
      list.splice(target, 0, item);
      const [rc] = rects.splice(cur, 1);
      rects.splice(target, 0, rc);
      touch.cur = target;
      touch.moved = true;
      // 换位后重置跟随基准，偏移归零，避免连续拖动时累积跳动
      touch.y = t.clientY;
      this.setData({ 'site.works': list, dragIndex: target, dragDy: 0 });
    } else {
      this.setData({ dragDy: dy });
    }
  },

  onWorkTouchEnd() {
    if (this._longTimer) { clearTimeout(this._longTimer); this._longTimer = null; }
    const touch = this._touch || {};
    this.setData({ dragIndex: -1, dragging: false, dragDy: 0 });
    if (touch.moved) this._markDirty();
    // 未进入拖拽态视为轻点：进入编辑
    if (!touch.active && touch.idx != null) this.openEditor(touch.idx);
    this._touch = null;
    this._rects = null;
  },

  openEditor(i) {
    wx.setStorageSync('edit_ctx', { index: i, works: this.data.site.works });
    wx.navigateTo({ url: '/pages/work-edit/work-edit' });
  },

  onAddWork() {
    const list = (this.data.site.works || []).slice();
    list.push({
      id: 'w' + Date.now(),
      title: '',
      en: '',
      cat: '出阁',
      date: '',
      place: '',
      cover: '',
      photos: []
    });
    this.setData({ 'site.works': list });
    this.openEditor(list.length - 1);
  },

  onDelWork(e) {
    const i = Number(e.currentTarget.dataset.i);
    const list = (this.data.site.works || []).slice();
    if (list.length <= 1) {
      wx.showToast({ title: '至少留一场作品', icon: 'none' });
      return;
    }
    wx.showModal({
      title: '删掉这一场？',
      content: '客户作品集里就没有这一场了，云上的图不动。',
      confirmColor: '#a8664a',
      success: (r) => {
        if (!r.confirm) return;
        list.splice(i, 1);
        this.setData({ 'site.works': list });
        this._markDirty();
      }
    });
  },

  async onSave() {
    if (this.data.saving) return;
    if (!this.data.dirty) {
      wx.showToast({ title: '内容没有改动', icon: 'none' });
      return;
    }
    const site = JSON.parse(JSON.stringify(this.data.site));
    site.packages = (site.packages || []).map((p) => {
      delete p.includesText;
      delete p.giftsText;
      delete p._key;
      return p;
    });
    delete site.servicesText;
    delete site.equipmentText;
    site.admins = this.data.admins || [];

    if (!site.works || !site.works.length) {
      wx.showToast({ title: '至少留一组作品', icon: 'none' });
      return;
    }

    // 套餐校验：名称非空、价格为有效数字
    const pkgs = site.packages || [];
    for (let i = 0; i < pkgs.length; i++) {
      const name = String(pkgs[i].name || '').trim();
      const price = Number(pkgs[i].price);
      if (!name) {
        this.setData({ tab: 'pricing' });
        wx.showToast({ title: `第 ${i + 1} 档套餐名称未填`, icon: 'none' });
        return;
      }
      if (pkgs[i].price === '' || pkgs[i].price === null || isNaN(price) || price < 0) {
        this.setData({ tab: 'pricing' });
        wx.showToast({ title: `第 ${i + 1} 档套餐价格需为数字`, icon: 'none' });
        return;
      }
      pkgs[i].name = name;
      pkgs[i].price = price;
    }

    // 微信号（非空时格式校验）
    const wxid = String(site.wechat || '').trim();
    if (wxid && !/^[A-Za-z][A-Za-z0-9_-]{5,19}$/.test(wxid)) {
      this.setData({ tab: 'brand' });
      wx.showToast({ title: '微信号格式不对（6–20 位字母数字）', icon: 'none' });
      return;
    }
    site.wechat = wxid;

    this.setData({ saving: true });
    wx.showLoading({ title: '保存中', mask: true });
    try {
      await data.saveSite(site);
      wx.hideLoading();
      this.setData({ saving: false, dirty: false });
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
