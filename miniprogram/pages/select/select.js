// pages/select/select.js
const cloud = require('../../libs/cloud');
const store = require('../../libs/store');
const data = require('../../libs/data');
const app = getApp();

Page({
  data: {
    eventId: '',
    title: '婚礼选片',
    loading: true,
    errMsg: '',
    photos: [],        // { code, path, url, star, hide }
    total: 0,
    ratedCount: 0,
    picksCount: 0,
    threshold: 4,
    filter: 'all',     // all | rated | good
    submitted: false,
    submitting: false,
    bigIdx: -1,
    wechat: ''
  },

  onLoad(query) {
    const q = query || {};
    let eventId = q.event || q.eventId || '';
    // 扫小程序码进入时，参数在 scene 里
    if (!eventId && q.scene) {
      try {
        const s = decodeURIComponent(q.scene);
        const m = s.match(/(?:event=)?(ev-[a-z0-9]+)/i);
        if (m) eventId = m[1];
      } catch (e) { /* ignore */ }
    }
    if (!eventId) {
      this.setData({ loading: false, errMsg: '这一场的照片还没发给你。收到摄影师发的选片卡片后，点进来就能逐张打分。' });
      this.loadWechat();
      return;
    }
    this.setData({ eventId });
    this.load(eventId);
  },

  // 从大图页返回时，把那边改过的星级同步回网格
  onShow() {
    const s = store.state;
    if (!s.dirty || !s.photos.length || s.eventId !== this.data.eventId) return;
    const starMap = {};
    s.photos.forEach((p) => { starMap[p.code] = p.star; });

    const filter = this.data.filter;
    const photos = this.data.photos.map((p) => {
      const star = starMap[p.code] != null ? starMap[p.code] : p.star;
      const next = Object.assign({}, p, { star });
      next.hide = filter === 'all' ? false : !this.matchFilter(next, filter);
      return next;
    });
    s.dirty = false;
    this.setData({ photos }, () => this.recount());
  },

  async load(eventId) {
    this.setData({ loading: true, errMsg: '' });
    try {
      const db = await cloud.getDB();

      // 场次
      const alb = await db.collection('albums').where({ event_id: eventId }).get();
      const album = (alb.data || [])[0];
      if (!album) {
        this.setData({ loading: false, errMsg: '场次不存在或链接已失效' });
        return;
      }
      const title = album.title || '婚礼选片';
      const threshold = album.threshold || app.globalData.defaultThreshold || 4;
      wx.setNavigationBarTitle({ title });
      this.setData({ title, threshold });

      // 照片
      const ph = await db.collection('photos').where({ event_id: eventId }).orderBy('order', 'asc').get();
      const photos = (ph.data || []).map((p) => ({
        code: p.code,
        path: p.fileID || '',
        url: '',
        star: 0,
        hide: false
      }));

      // 云端已提交的评分（以云端为准回填）
      let submitted = false;
      try {
        const rt = await db.collection('ratings').where({ event_id: eventId }).get();
        const rec = (rt.data || [])[0];
        if (rec) {
          submitted = true;
          const map = {};
          (rec.ratings || []).forEach((x) => { if (x && x.code != null) map[x.code] = x.star; });
          photos.forEach((p) => { p.star = map[p.code] || 0; });
        }
      } catch (e) {
        console.warn('[select] 读取历史评分失败', e);
      }

      this.setData({ photos, total: photos.length, loading: false, submitted });
      this.recount();

      // 给大图页共享这份数据
      store.reset(eventId, title, threshold, photos, submitted);

      if (photos.length) this.fillUrls();
    } catch (e) {
      console.error('[select] 加载失败', e);
      this.setData({ loading: false, errMsg: '加载失败：' + ((e && e.message) || e) });
    }
  },

  // 分批取签名链接，避免一次请求过大
  async fillUrls() {
    const photos = this.data.photos;
    const BATCH = 40;
    for (let i = 0; i < photos.length; i += BATCH) {
      const slice = photos.slice(i, i + BATCH);
      const paths = slice.map((p) => p.path).filter(Boolean);
      if (!paths.length) continue;
      try {
        const map = await cloud.signedUrlMap(paths, 3600);
        const patch = {};
        slice.forEach((p, k) => {
          const url = map[p.path];
          if (url) patch['photos[' + (i + k) + '].url'] = url;
        });
        if (Object.keys(patch).length) this.setData(patch);
      } catch (e) {
        console.warn('[select] 换签名链接失败', e);
      }
    }
    // 换完链接后，把带 url 的版本同步给大图页
    store.reset(this.data.eventId, this.data.title, this.data.threshold, this.data.photos, this.data.submitted);
  },

  recount() {
    const photos = this.data.photos;
    const t = this.data.threshold;
    let rated = 0;
    let picks = 0;
    photos.forEach((p) => {
      if (p.star > 0) rated += 1;
      if (p.star >= t) picks += 1;
    });
    this.setData({ ratedCount: rated, picksCount: picks });
  },

  // 打分：只改当前这张卡，不重建整个列表
  onStar(e) {
    const idx = e.currentTarget.dataset.idx;
    const star = Number(e.currentTarget.dataset.star);
    const photos = this.data.photos;
    const cur = photos[idx];
    if (!cur) return;
    const next = cur.star === star ? 0 : star; // 再点一次同星可取消
    store.setStar(cur.code, next);

    // 局部更新星标（5 个格子一起刷，成本很低）
    const patch = {};
    patch['photos[' + idx + '].star'] = next;
    if (this.data.filter !== 'all') {
      patch['photos[' + idx + '].hide'] = !this.matchFilter(Object.assign({}, cur, { star: next }), this.data.filter);
    }
    this.setData(patch, () => this.recount());
  },

  matchFilter(p, filter) {
    if (filter === 'rated') return p.star > 0;
    if (filter === 'good') return p.star >= this.data.threshold;
    return true;
  },

  onFilter(e) {
    const filter = e.currentTarget.dataset.filter;
    if (filter === this.data.filter) return;
    const photos = this.data.photos.map((p) => ({
      code: p.code,
      path: p.path,
      url: p.url,
      star: p.star,
      hide: this.matchFilter(p, filter) ? false : true
    }));
    this.setData({ filter, photos });
  },

  onPreview(e) {
    const code = e.currentTarget.dataset.code;
    const photos = this.data.photos;
    let idx = -1;
    photos.forEach((p, i) => { if (p.code === code) idx = i; });
    if (idx < 0 || !photos[idx].url) return;
    wx.navigateTo({ url: '/pages/viewer/viewer?code=' + code + '&index=' + idx });
  },

  async onSubmit() {
    if (this.data.submitting) return;
    const photos = this.data.photos;
    const rated = photos.filter((p) => p.star > 0);
    if (!rated.length) {
      wx.showToast({ title: '请先给照片打分', icon: 'none' });
      return;
    }
    this.setData({ submitting: true });
    wx.showLoading({ title: '提交中', mask: true });
    try {
      const db = await cloud.getDB();
      const payload = {
        event_id: this.data.eventId,
        title: this.data.title,
        ratings: rated.map((p) => ({ code: p.code, star: p.star })),
        picks: photos.filter((p) => p.star >= this.data.threshold).map((p) => p.code).sort(),
        submitted_at: Date.now(),
        status: 'pending'
      };
      const exist = await db.collection('ratings').where({ event_id: this.data.eventId }).get();
      const rec = (exist.data || [])[0];
      if (rec) {
        await db.collection('ratings').doc(rec._id).update(payload);
      } else {
        await db.collection('ratings').add(payload);
      }
      wx.hideLoading();
      this.setData({ submitting: false, submitted: true });
      wx.showModal({
        title: '已提交',
        content: `给 ${rated.length} 张打了分，精选 ${payload.picks.length} 张。之后还能继续调整再提交。`,
        showCancel: false,
        confirmText: '继续看'
      });
    } catch (e) {
      console.error('[select] 提交失败', e);
      wx.hideLoading();
      this.setData({ submitting: false });
      wx.showToast({ title: '提交失败，请检查网络', icon: 'none' });
    }
  },

  async loadWechat() {
    try {
      const p = await data.getProfile();
      this.setData({ wechat: (p && p.wechat) || 'AlangWenzi' });
    } catch (e) {
      this.setData({ wechat: 'AlangWenzi' });
    }
  },

  copyWechat() {
    const wxid = (this.data.wechat || 'AlangWenzi').trim();
    wx.setClipboardData({
      data: wxid,
      success: () => wx.showToast({ title: '微信号已复制，去微信粘贴', icon: 'none' })
    });
  },

  onShareAppMessage() {
    return {
      title: this.data.title + ' · 选片',
      path: '/pages/select/select?event=' + this.data.eventId
    };
  }
});
