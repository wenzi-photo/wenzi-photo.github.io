// libs/data.js —— 内容数据层（作品 / 套餐 / 简介 / 留言）
// 优先读云端集合；读不到时用内置默认内容兜底，保证页面不空白。
const cloud = require('./cloud');
const codec = require('./codec');

const DEFAULT_PROFILE = {
  name: '文子婚礼摄影',
  brand: '文子婚礼摄影',
  brand_en: 'WENZI WEDDING',
  brandLine: 'WENZI · WEDDING PHOTOGRAPHY',
  avatar: '',
  slogan: '一个人，一台相机，记录一场婚礼真正发生的样子。',
  city: '广东 · 茂名',
  years: '8',
  intro:
    '我是一名婚礼跟拍摄影师，广东茂名人，做婚礼跟拍第 8 年。\n\n不摆拍、不喊口令，尽量让婚礼按它本来的节奏走。我习惯站在稍远一点的地方，等那些没被安排的瞬间自己出现——父亲替女儿别上胸花的手，散场时母亲一个人坐在角落，朋友笑到眼睛都没了。\n\n单人跟拍，从早妆到散场全程在场，当天所有照片都由我自己拍、自己修。',
  equipment: ['Canon EOS R6', 'Canon EOS RP', 'RF 35mm F1.8', 'RF 85mm F2', 'EF 24-70mm F2.8'],
  services: ['婚礼跟拍', '领证跟拍', '出阁 · 回门宴', '约拍'],
  process: [
    { t: '沟通', d: '提前聊一次，确认流程、场地、在意的人和必须拍到的画面。' },
    { t: '拍摄', d: '当天从早妆跟到散场，不干预流程，只在对的位置等。' },
    { t: '交付', d: '7 个工作日内出预览，线上选片，选完 15 天内交付精修原图。' }
  ],
  wechat: 'AlangWenzi',
  phone: '',
  hero: 'https://wenzi-photo-d5g7d8v4ld307c0af-1307328963.tcloudbaseapp.com/work_photos/share.jpg',
  qr: '/images/wx-qr.jpg',
  notice: '档期有限，建议提前 1–2 个月预定。',
  contactTitle: '聊聊你的婚礼',
  contactSub: '留下婚期和联系方式，我会在当天回你。急着定的话，直接加微信更快。',
  contactOnlineT: '在线咨询',
  contactWxT: '微信添加',
  heroSlides: []
};

// 首页兜底轮播图（后台未配置首页图时使用，均为静态托管公读直链）
const SLIDE_CDN = 'https://wenzi-photo-d5g7d8v4ld307c0af-1307328963.tcloudbaseapp.com/work_photos/';
const DEFAULT_SLIDES = [
  SLIDE_CDN + 'C02.jpg', SLIDE_CDN + 'C03.jpg', SLIDE_CDN + 'D01.jpg',
  SLIDE_CDN + 'D02.jpg', SLIDE_CDN + 'D06.jpg'
];

const DEFAULT_PACKAGES = [
  {
    pkg_id: 'standard',
    name: '摄影单机跟拍',
    price: 2180,
    unit: '场',
    desc: '加精修：25 元/张',
    includes: ['精修 50 张', '保底原片 300（调色）', '多拍多送'],
    gifts: [],
    poster: '',
    popular: true,
    order: 1
  }
];

const cache = { profile: null, packages: null, works: null, site: null, ts: 0 };
const TTL = 5 * 60 * 1000;

function fresh() {
  return Date.now() - cache.ts < TTL;
}

// 设计台同步到云端的内容（存在 photos 集合里，event_id 固定）
async function getSite(force) {
  if (!force && cache.site && fresh()) return cache.site;
  try {
    const db = await cloud.getDB();
    const q = await db.collection('photos').where({ event_id: 'site-content' }).get();
    const list = (q.data || []).filter((x) => x && x.payload);
    if (list.length) {
      list.sort((a, b) => String(b.code || '').localeCompare(String(a.code || '')));
      cache.site = list[0].payload;
      cache.ts = Date.now();
      return cache.site;
    }
  } catch (e) {
    console.warn('[data] 站点内容读取失败', e);
  }
  return null;
}

function toProfile(site) {
  if (!site) return null;
  return {
    name: site.name || DEFAULT_PROFILE.name,
    brand: site.brand || DEFAULT_PROFILE.brand,
    brand_en: site.brandEn || DEFAULT_PROFILE.brand_en,
    brandLine: site.brandLine || DEFAULT_PROFILE.brandLine,
    slogan: site.slogan || DEFAULT_PROFILE.slogan,
    city: site.city || DEFAULT_PROFILE.city,
    years: site.years || DEFAULT_PROFILE.years,
    intro: site.intro || DEFAULT_PROFILE.intro,
    equipment: site.equipment || DEFAULT_PROFILE.equipment,
    services: site.services || DEFAULT_PROFILE.services,
    process: site.process || DEFAULT_PROFILE.process,
    wechat: site.wechat || DEFAULT_PROFILE.wechat,
    phone: site.phone || '',
    hero: site.hero || DEFAULT_PROFILE.hero,
    qr: site.qr || DEFAULT_PROFILE.qr,
    notice: site.notice || DEFAULT_PROFILE.notice,
    contactTitle: site.contactTitle || DEFAULT_PROFILE.contactTitle,
    contactSub: site.contactSub || DEFAULT_PROFILE.contactSub,
    contactOnlineT: site.contactOnlineT || DEFAULT_PROFILE.contactOnlineT,
    contactWxT: site.contactWxT || DEFAULT_PROFILE.contactWxT,
    avatar: (site.avatar && !/^wxfile:|^http:\/\/tmp\//.test(site.avatar)) ? site.avatar : '',
    bodyBg: (site.bodyBg && !/^wxfile:|^http:\/\/tmp\//.test(site.bodyBg)) ? site.bodyBg : '',
    heroSlides: Array.isArray(site.heroSlides) ? site.heroSlides : [],
    entryPricingImg: (site.entryPricingImg && !/^wxfile:|^http:\/\//.test(site.entryPricingImg)) ? site.entryPricingImg : '',
    entryWorksImg: (site.entryWorksImg && !/^wxfile:|^http:\/\//.test(site.entryWorksImg)) ? site.entryWorksImg : ''
  };
}

// 反向：把内置默认内容拼成设计台同构的结构，供小程序内编辑
function buildDefaultSite() {
  return {
    brand: DEFAULT_PROFILE.brand,
    brandEn: DEFAULT_PROFILE.brand_en,
    brandLine: DEFAULT_PROFILE.brandLine,
    slogan: DEFAULT_PROFILE.slogan,
    sub: DEFAULT_PROFILE.city + ' · 单人婚礼跟拍 · 第 ' + DEFAULT_PROFILE.years + ' 年',
    city: DEFAULT_PROFILE.city,
    years: DEFAULT_PROFILE.years,
    intro: DEFAULT_PROFILE.intro,
    equipment: DEFAULT_PROFILE.equipment.slice(),
    services: DEFAULT_PROFILE.services.slice(),
    process: DEFAULT_PROFILE.process.map((p) => ({ t: p.t, d: p.d })),
    wechat: DEFAULT_PROFILE.wechat,
    phone: '',
    hero: DEFAULT_PROFILE.hero,
    qr: DEFAULT_PROFILE.qr,
    notice: DEFAULT_PROFILE.notice,
    contactTitle: DEFAULT_PROFILE.contactTitle,
    contactSub: DEFAULT_PROFILE.contactSub,
    contactOnlineT: DEFAULT_PROFILE.contactOnlineT,
    contactWxT: DEFAULT_PROFILE.contactWxT,
    admins: [],
    avatar: DEFAULT_PROFILE.avatar || '',
    heroSlides: [],
    entryPricingImg: '',
    entryWorksImg: '',
    packages: DEFAULT_PACKAGES.map((p) => ({
      name: p.name,
      price: p.price,
      unit: p.unit,
      desc: p.desc,
      cover: p.cover || '',
      poster: p.poster || '',
      includes: (p.includes || []).slice(),
      gifts: (p.gifts || []).slice(),
      hot: !!p.popular
    })),
    works: DEFAULT_WORKS.map((w) => ({
      id: w.work_id,
      title: w.title,
      en: w.en,
      cat: w.category,
      date: w.shoot_date,
      place: w.location,
      cover: w.cover,
      photos: (w.photos || []).slice()
    }))
  };
}

// 保存：新增一个版本（READONLY 权限只允许新增本人数据）
async function saveSite(site) {
  const db = await cloud.getDB();
  const res = await db.collection('photos').add({
    event_id: 'site-content',
    code: 'v' + Date.now(),
    order: 0,
    payload: site,
    saved_at: Date.now()
  });
  cache.site = site;
  cache.profile = null;
  cache.packages = null;
  cache.works = null;
  cache.ts = 0;
  return res;
}

// 管理员白名单（openid 数组）写回：读取最新站点配置，仅覆盖 admins 后存新版本
async function setAdmins(list) {
  const site = (await getSite(true)) || buildDefaultSite();
  site.admins = (list || []).filter(Boolean);
  await saveSite(site);
  cache.site = site;
  return site.admins;
}

// 上传一张封面图到云存储，返回可长期使用的访问地址
async function uploadCover(tempPath, name) {
  const st = await cloud.getStorage();
  const ext = /\.png$/i.test(tempPath) ? '.png' : '.jpg';
  const fileName = (name || Date.now()) + ext;
  const path = 'site/covers/' + fileName;
  const contentType = ext === '.png' ? 'image/png' : 'image/jpeg';

  // 关键：SDK 在小程序端若直接把本地临时路径字符串当 body 上传，会把路径文本写进对象；
  // 先读成二进制再传，保证上传的是图片内容（读取失败才回退路径字符串）。
  let body = tempPath;
  try {
    const fs = wx.getFileSystemManager();
    body = fs.readFileSync(tempPath);
  } catch (e) {
    console.warn('[uploadCover] 读取本地临时文件失败，回退路径直传', e);
  }

  const up = await st.upload(path, body, { contentType });
  // SDK 失败时返回 { data:null, error } 而不抛错，必须显式校验，避免把不存在的路径写入库
  if (!up || up.error || !up.data) {
    const err = up && up.error;
    throw new Error((err && (err.message || err.statusCode || err.name)) || '上传失败');
  }
  const remote = up.data.path || up.data.fullPath || path;
  const map = await cloud.signedUrlMap([remote], 86400 * 365 * 3);
  const signed = map[remote] || Object.values(map).find(Boolean) || '';
  // 优先签名长链；拿不到时回退对象路径，读取侧会再补签，避免存入不可解析的脏值
  return signed || remote;
}

function toPackages(site) {
  if (!site || !site.packages || !site.packages.length) return null;
  return site.packages.map((p, i) => ({
    pkg_id: 'p' + (i + 1),
    name: p.name,
    price: p.price,
    unit: p.unit || '场',
    desc: p.desc || '',
    includes: p.includes || [],
    gifts: p.gifts || [],
    cover: p.cover || '',
    poster: p.poster || '',
    popular: !!p.hot,
    order: i + 1
  }));
}

const CAT_MAP = {
  '出阁': '出阁 · 回门宴',
  '回门': '出阁 · 回门宴',
  '回门宴': '出阁 · 回门宴',
  '喜宴': '婚礼跟拍',
  '婚礼': '婚礼跟拍',
  '跟拍': '婚礼跟拍',
  '婚纱': '约拍',
  '写真': '约拍',
  '领证': '领证跟拍',
  '约拍': '约拍'
};

function normCat(c) {
  const k = String(c || '').trim();
  return CAT_MAP[k] || k || '婚礼跟拍';
}

function toWorks(site) {
  if (!site || !site.works || !site.works.length) return null;
  return site.works.map((w, i) => ({
    work_id: w.id || 'w' + (i + 1),
    title: w.title,
    en: w.en || '',
    category: normCat(w.cat),
    location: w.place || '',
    shoot_date: w.date || '',
    desc: w.desc || '',
    cover: w.cover,
    photos: w.photos || [],
    order: i + 1
  }));
}

async function getProfile(force) {
  if (!force && cache.profile && fresh()) return cache.profile;
  const site = await getSite(force);
  const fromSite = toProfile(site);
  if (fromSite) {
    // 头像若存的是云存储对象路径，读取时补签成可访问链接（兼容历史脏数据）
    if (fromSite.avatar && !/^https?:\/\//.test(fromSite.avatar)) {
      try {
        const signed = await signPhotos([fromSite.avatar], 86400 * 365 * 3);
        fromSite.avatar = (signed && signed[0]) || '';
      } catch (e) {
        fromSite.avatar = '';
      }
    }
    // 介绍区背景图同样按对象路径补签
    if (fromSite.bodyBg && !/^https?:\/\//.test(fromSite.bodyBg)) {
      try {
        const signed = await signPhotos([fromSite.bodyBg], 86400 * 365 * 3);
        fromSite.bodyBg = (signed && signed[0]) || '';
      } catch (e) {
        fromSite.bodyBg = '';
      }
    }
    // 首页轮播图同样按对象路径补签，剔除补签失败的脏项
    if (Array.isArray(fromSite.heroSlides) && fromSite.heroSlides.length) {
      try {
        const signed = await signPhotos(fromSite.heroSlides, 86400 * 365 * 3);
        fromSite.heroSlides = signed.filter(Boolean);
      } catch (e) {
        fromSite.heroSlides = [];
      }
    }
    cache.profile = fromSite;
    return fromSite;
  }
  try {
    const db = await cloud.getDB();
    const r = await db.collection('profile').where({ key: 'main' }).get();
    const rec = (r.data || [])[0];
    if (rec) {
      const merged = Object.assign({}, DEFAULT_PROFILE, rec);
      cache.profile = merged;
      return merged;
    }
  } catch (e) {
    console.warn('[data] profile 读取失败，用默认内容', e);
  }
  cache.profile = DEFAULT_PROFILE;
  return DEFAULT_PROFILE;
}

async function getPackages(force) {
  if (!force && cache.packages && fresh()) return cache.packages;
  const site = await getSite(force);
  const fromSite = toPackages(site);
  if (fromSite) {
    cache.packages = fromSite;
    return fromSite;
  }
  try {
    const db = await cloud.getDB();
    const r = await db.collection('packages').orderBy('order', 'asc').get();
    const list = (r.data || []).filter((x) => x && x.name);
    if (list.length) {
      cache.packages = list;
      return list;
    }
  } catch (e) {
    console.warn('[data] packages 读取失败，用默认内容', e);
  }
  cache.packages = DEFAULT_PACKAGES;
  return DEFAULT_PACKAGES;
}

// 作品集内置内容（照片托管在静态托管域名，image 组件可直接显示）
const CDN = 'https://wenzi-photo-d5g7d8v4ld307c0af-1307328963.tcloudbaseapp.com/work_photos/';

function set(base, names) {
  return names.map((n) => CDN + base + n + '.jpg');
}

const DEFAULT_WORKS = [
  {
    work_id: 'leaving',
    title: '出阁',
    en: 'THE LEAVING',
    category: '婚礼',
    location: '茂名 · 高州',
    shoot_date: '2026.11.16',
    desc: '从家门到车门，那一小段路最长',
    cover: CDN + 'C01.jpg',
    photos: set('C', ['01', '02', '03', '04', '05', '06', '07', '08']),
    order: 1
  },
  {
    work_id: 'feast',
    title: '喜宴',
    en: 'THE FEAST',
    category: '婚礼',
    location: '茂名 · 高州',
    shoot_date: '2026.11.24',
    desc: '人声、红色的纸屑、和不肯散场的午后',
    cover: CDN + 'D01.jpg',
    photos: set('D', ['01', '02', '03', '04', '05', '06', '07', '08']),
    order: 2
  }
];

async function getWorks(force) {
  if (!force && cache.works && fresh()) return cache.works;
  const site = await getSite(force);
  const fromSite = toWorks(site);
  if (fromSite) {
    cache.works = fromSite;
    return fromSite;
  }
  try {
    const db = await cloud.getDB();
    const r = await db.collection('works').orderBy('order', 'asc').get();
    const list = (r.data || []).filter((x) => x && x.work_id && x.published !== false);
    if (list.length) {
      cache.works = list;
      return list;
    }
  } catch (e) {
    console.warn('[data] works 读取失败，用内置作品', e);
  }
  cache.works = DEFAULT_WORKS;
  return DEFAULT_WORKS;
}

async function getWork(workId) {
  const list = await getWorks();
  const hit = list.filter((w) => w.work_id === workId)[0];
  if (hit) return hit;
  try {
    const db = await cloud.getDB();
    const r = await db.collection('works').where({ work_id: workId }).get();
    return (r.data || [])[0] || null;
  } catch (e) {
    return null;
  }
}

// 作品照片：http(s) 直达；云存储对象路径批量换签名链接
async function signPhotos(paths, expires) {
  const list = (paths || []).filter(Boolean);
  if (!list.length) return [];
  const remote = list.filter((p) => /^https?:\/\//.test(p));
  if (remote.length === list.length) return list;
  try {
    const map = await cloud.signedUrlMap(list.filter((p) => !/^https?:\/\//.test(p)), expires || 3600);
    return list.map((p) => (/^https?:\/\//.test(p) ? p : map[p] || ''));
  } catch (e) {
    console.warn('[data] 签名链接失败', e);
    return list.map((p) => (/^https?:\/\//.test(p) ? p : ''));
  }
}

async function addLead(payload) {
  const db = await cloud.getDB();
  const doc = Object.assign(
    { created_at: Date.now(), status: 'new', source: 'miniprogram' },
    payload || {}
  );
  const rec = {
    event_id: 'site-leads',
    code: 'L' + Date.now() + Math.random().toString(36).slice(2, 5),
    payload: codec.encode(JSON.stringify(doc)),
    saved_at: Date.now()
  };
  let saved = false;
  try {
    await db.collection('photos').add(rec);
    saved = true;
  } catch (e) {}
  try {
    await db.collection('leads').add(doc);
    saved = true;
  } catch (e) {}
  if (!saved) throw new Error('save failed');
  return rec;
}

async function listLeads() {
  const db = await cloud.getDB();
  const r = await db.collection('photos')
    .where({ event_id: 'site-leads' })
    .limit(50)
    .get();
  const rows = (r.data || []).map(d => {
    let o = {};
    try {
      o = JSON.parse(codec.decode(d.payload)) || {};
    } catch (e) {}
    o._id = d._id || d.id || '';
    o._code = d.code || '';
    o._at = d.saved_at || 0;
    return o;
  });
  return rows.sort((a, b) => (b._at || 0) - (a._at || 0));
}

// 删除一条预约线索（按 code 定位 photos 记录并移除；leads 集合尽力同步）
async function deleteLead(code) {
  if (!code) throw new Error('缺少记录编号');
  const db = await cloud.getDB();
  const r = await db.collection('photos')
    .where({ event_id: 'site-leads' })
    .limit(100)
    .get();
  const rows = r.data || [];
  const target = rows.find(d => (d.code || '') === code);
  if (!target) throw new Error('记录不存在或已被删除');
  const docId = target._id || target.id;

  let removed = false;
  let lastErr = null;
  // 方式一：按主键删除
  if (docId) {
    try {
      await db.collection('photos').doc(docId).remove();
      removed = true;
    } catch (e) { lastErr = e; }
  }
  // 方式二：按条件批量删除兜底
  if (!removed) {
    try {
      await db.collection('photos').where({ event_id: 'site-leads', code }).remove();
      removed = true;
    } catch (e) { lastErr = e; }
  }
  if (!removed) {
    throw new Error((lastErr && (lastErr.message || lastErr.code)) || '删除被权限拒绝');
  }

  // 同步清理 leads 集合（尽力，不阻塞主流程）
  try {
    const doc = JSON.parse(codec.decode(target.payload) || '{}');
    const lr = await db.collection('leads')
      .where({ created_at: doc.created_at, contact: doc.contact })
      .get();
    (lr.data || []).forEach(x => {
      try { db.collection('leads').doc(x._id || x.id).remove(); } catch (e) {}
    });
  } catch (e) {}
}

module.exports = {
  DEFAULT_PROFILE,
  DEFAULT_PACKAGES,
  DEFAULT_WORKS,
  DEFAULT_SLIDES,
  getSite,
  buildDefaultSite,
  saveSite,
  setAdmins,
  uploadCover,
  getProfile,
  getPackages,
  getWorks,
  getWork,
  signPhotos,
  addLead,
  listLeads,
  deleteLead
};
