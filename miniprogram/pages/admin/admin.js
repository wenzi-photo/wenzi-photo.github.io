// pages/admin/admin.js —— 小程序内编辑作品 / 套餐 / 简介
const data = require('../../libs/data');
const auth = require('../../libs/auth');

Page({
  data: {
    ready: false,
    tab: 'works',
    site: null,
    saving: false,
    tips: '',
    openPkg: -1,
    openid: '',
    openidDbg: '',
    admins: [],
    newAdminOid: '',
    showWorkPicker: false,
    workImages: []
  },

  noop() {},

  async onLoad(query) {
    this._tab = (query && query.tab) || 'works';
    const ok = await auth.checkAdmin();
    if (ok) {
      this.boot();
      return;
    }
    this.askPwd();
  },

  // 口令兜底通道：白名单命中直接进；首个超管自动登记；其余展示编号拒绝
  askPwd() {
    wx.showModal({
      title: '管理入口',
      editable: true,
      placeholderText: '输入口令',
      success: (r) => {
        if (r.confirm && auth.checkPwd(r.content)) {
          // 口令为超管兜底：校验通过即进入后台；进后台后可点“把当前微信加为管理员”写回白名单。
          auth.markAdmin();
          this.boot();
          return;
        }
        wx.showToast({ title: '口令不对', icon: 'none' });
        setTimeout(() => wx.navigateBack(), 700);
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
      site.packages = (site.packages || []).map((p) => Object.assign({}, p, {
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
  },

  onHot(e) {
    const i = e.currentTarget.dataset.i;
    const list = this.data.site.packages.map((p, k) => Object.assign({}, p, { hot: k === Number(i) }));
    this.setData({ 'site.packages': list });
  },

  onTogglePkg(e) {
    const i = Number(e.currentTarget.dataset.i);
    this.setData({ openPkg: this.data.openPkg === i ? -1 : i });
  },

  async onPkgCover(e) {
    const pi = Number(e.currentTarget.dataset.i);
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType: ['original', 'compressed'],
      success: async (res) => {
        const temp = res.tempFiles[0].tempFilePath;
        wx.showLoading({ title: '上传中', mask: true });
        try {
          const url = await data.uploadCover(temp, 'pkg_' + Date.now());
          const list = this.data.site.packages.slice();
          list[pi] = Object.assign({}, list[pi], { cover: url });
          this.setData({ 'site.packages': list });
          wx.hideLoading();
        } catch (err) {
          console.error('[admin] 套餐封面上传失败', err);
          wx.hideLoading();
          wx.showToast({ title: '上传失败', icon: 'none' });
        }
      }
    });
  },


  async onPkgPoster(e) {
    const pi = Number(e.currentTarget.dataset.i);
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType: ['original', 'compressed'],
      success: async (res) => {
        const temp = res.tempFiles[0].tempFilePath;
        wx.showLoading({ title: '上传中', mask: true });
        try {
          const url = await data.uploadCover(temp, 'pkg-poster-' + Date.now());
          const list = this.data.site.packages.slice();
          list[pi] = Object.assign({}, list[pi], { poster: url });
          this.setData({ 'site.packages': list });
          wx.hideLoading();
        } catch (err) {
          console.error('[admin] 套餐整页图上传失败', err);
          wx.hideLoading();
          wx.showToast({ title: '上传失败', icon: 'none' });
        }
      }
    });
  },

  onRemovePkgPoster(e) {
    const pi = Number(e.currentTarget.dataset.i);
    const list = this.data.site.packages.slice();
    list[pi] = Object.assign({}, list[pi], { poster: '' });
    this.setData({ 'site.packages': list });
  },

  async onAvatar() {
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
          this.setData({ 'site.avatar': url });
          wx.hideLoading();
        } catch (err) {
          console.error('[admin] 头像上传失败', err);
          wx.hideLoading();
          wx.showToast({ title: '上传失败', icon: 'none' });
        }
      }
    });
  },

  async onBodyBg() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType: ['original', 'compressed'],
      success: async (res) => {
        const temp = res.tempFiles[0].tempFilePath;
        wx.showLoading({ title: '上传中', mask: true });
        try {
          const url = await data.uploadCover(temp, 'bodybg_' + Date.now());
          this.setData({ 'site.bodyBg': url });
          wx.hideLoading();
        } catch (err) {
          console.error('[admin] 背景图上传失败', err);
          wx.hideLoading();
          wx.showToast({ title: '上传失败', icon: 'none' });
        }
      }
    });
  },

  async onEntryPricing() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType: ['original', 'compressed'],
      success: async (res) => {
        const temp = res.tempFiles[0].tempFilePath;
        wx.showLoading({ title: '上传中', mask: true });
        try {
          const url = await data.uploadCover(temp, 'entry-pricing_' + Date.now());
          this.setData({ 'site.entryPricingImg': url });
          wx.hideLoading();
        } catch (err) {
          console.error('[admin] 套餐入口图上传失败', err);
          wx.hideLoading();
          wx.showToast({ title: '上传失败', icon: 'none' });
        }
      }
    });
  },

  async onEntryWorks() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType: ['original', 'compressed'],
      success: async (res) => {
        const temp = res.tempFiles[0].tempFilePath;
        wx.showLoading({ title: '上传中', mask: true });
        try {
          const url = await data.uploadCover(temp, 'entry-works_' + Date.now());
          this.setData({ 'site.entryWorksImg': url });
          wx.hideLoading();
        } catch (err) {
          console.error('[admin] 作品集入口图上传失败', err);
          wx.hideLoading();
          wx.showToast({ title: '上传失败', icon: 'none' });
        }
      }
    });
  },

  async onHero() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType: ['original', 'compressed'],
      success: async (res) => {
        const temp = res.tempFiles[0].tempFilePath;
        wx.showLoading({ title: '上传中', mask: true });
        try {
          const url = await data.uploadCover(temp, 'hero_' + Date.now());
          this.setData({ 'site.hero': url });
          wx.hideLoading();
        } catch (err) {
          console.error('[admin] 首图上传失败', err);
          wx.hideLoading();
          wx.showToast({ title: '上传失败', icon: 'none' });
        }
      }
    });
  },

  // ===== 首页轮播图 =====
  _pushSlide(url) {
    if (!url) return;
    const list = (this.data.site.heroSlides || []).slice();
    if (list.indexOf(url) >= 0) {
      wx.showToast({ title: '这张已在首页', icon: 'none' });
      return;
    }
    if (list.length >= 6) {
      wx.showToast({ title: '首页轮播最多 6 张', icon: 'none' });
      return;
    }
    list.push(url);
    this.setData({ 'site.heroSlides': list, showWorkPicker: false });
    wx.showToast({ title: '已加入首页轮播', icon: 'none' });
  },

  onHeroSlideUpload() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType: ['original', 'compressed'],
      success: async (res) => {
        const temp = res.tempFiles[0].tempFilePath;
        wx.showLoading({ title: '上传中', mask: true });
        try {
          const url = await data.uploadCover(temp, 'hero_' + Date.now());
          this._pushSlide(url);
          wx.hideLoading();
        } catch (err) {
          console.error('[admin] 首页图上传失败', err);
          wx.hideLoading();
          wx.showToast({ title: '上传失败，可稍后再试', icon: 'none' });
        }
      }
    });
  },

  onRemoveHeroSlide(e) {
    const i = Number(e.currentTarget.dataset.i);
    const list = (this.data.site.heroSlides || []).slice();
    list.splice(i, 1);
    this._syncSlideSelection(list);
    this.setData({ 'site.heroSlides': list });
  },

  onRemoveHeroSlideByUrl(e) {
    const url = e.currentTarget.dataset.url;
    const list = (this.data.site.heroSlides || []).slice().filter((u) => u !== url);
    this._syncSlideSelection(list);
    this.setData({ 'site.heroSlides': list });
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
  },

  async onQr() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType: ['original', 'compressed'],
      success: async (res) => {
        const temp = res.tempFiles[0].tempFilePath;
        wx.showLoading({ title: '上传中', mask: true });
        try {
          const url = await data.uploadCover(temp, 'qr_' + Date.now());
          this.setData({ 'site.qr': url });
          wx.hideLoading();
        } catch (err) {
          console.error('[admin] 二维码上传失败', err);
          wx.hideLoading();
          wx.showToast({ title: '上传失败', icon: 'none' });
        }
      }
    });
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
        data.setAdmins(next).then((list) => this.setData({ admins: list }));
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
      }
    });
  },

  onGoWork(e) {
    this.openEditor(Number(e.currentTarget.dataset.i));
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

  async onSave() {
    if (this.data.saving) return;
    const site = JSON.parse(JSON.stringify(this.data.site));
    site.packages = (site.packages || []).map((p) => {
      delete p.includesText;
      delete p.giftsText;
      return p;
    });
    delete site.servicesText;
    delete site.equipmentText;
    site.admins = this.data.admins || [];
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
