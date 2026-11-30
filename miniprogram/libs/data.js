// libs/data.js —— 内容数据层（作品 / 套餐 / 简介 / 留言）
// 优先读云端集合；读不到时用内置默认内容兜底，保证页面不空白。
const cloud = require('./cloud');

const DEFAULT_PROFILE = {
  name: '蚊子',
  brand: '蚊子 · 婚礼跟拍',
  brand_en: 'WENZI WEDDING',
  slogan: '一个人，一台相机，记录一场婚礼真正发生的样子。',
  city: '广东 · 茂名',
  years: '8',
  intro:
    '我是蚊子，广东茂名人，做婚礼跟拍第 8 年。\n\n不摆拍、不喊口令，尽量让婚礼按它本来的节奏走。我习惯站在稍远一点的地方，等那些没被安排的瞬间自己出现——父亲替女儿别上胸花的手，散场时母亲一个人坐在角落，朋友笑到眼睛都没了。\n\n单人跟拍，从早妆到散场全程在场，当天所有照片都由我自己拍、自己修。',
  equipment: ['Canon EOS R6', 'Canon EOS RP', 'RF 35mm F1.8', 'RF 85mm F2', 'EF 24-70mm F2.8'],
  services: ['婚礼全天跟拍', '订婚 / 领证跟拍', '婚纱写真', '商业活动记录'],
  process: [
    { t: '沟通', d: '提前聊一次，确认流程、场地、在意的人和必须拍到的画面。' },
    { t: '拍摄', d: '当天从早妆跟到散场，不干预流程，只在对的位置等。' },
    { t: '交付', d: '7 个工作日内出预览，线上选片，选完 15 天内交付精修原图。' }
  ],
  wechat: 'FMzailushang',
  phone: '',
  notice: '档期有限，建议提前 1–2 个月预定。'
};

const DEFAULT_PACKAGES = [
  {
    pkg_id: 'basic',
    name: '轻享档',
    price: 1680,
    unit: '场',
    desc: '半天跟拍，适合小型仪式或领证',
    includes: ['4 小时跟拍', '精修 80 张', '全部原片（调色）', '线上选片'],
    gifts: [],
    popular: false,
    order: 1
  },
  {
    pkg_id: 'standard',
    name: '标准档',
    price: 2180,
    unit: '场',
    desc: '全天跟拍，从早妆到散场',
    includes: ['全天跟拍（8 小时）', '精修 150 张', '全部原片（调色）', '线上选片', '7 个工作日出预览'],
    gifts: ['赠 10 寸摆台一个'],
    popular: true,
    order: 2
  },
  {
    pkg_id: 'premium',
    name: '尊享档',
    price: 2980,
    unit: '场',
    desc: '全天跟拍 + 双机位 + 快剪',
    includes: ['全天跟拍（10 小时）', '精修 220 张', '全部原片（调色）', '双机位', '当天快剪 1 条', '线上选片'],
    gifts: ['赠 12 寸相册一本', '赠 10 寸摆台一个'],
    popular: false,
    order: 3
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
    name: '蚊子',
    brand: site.brand || DEFAULT_PROFILE.brand,
    brand_en: site.brandEn || DEFAULT_PROFILE.brand_en,
    slogan: site.slogan || DEFAULT_PROFILE.slogan,
    city: site.city || DEFAULT_PROFILE.city,
    years: site.years || DEFAULT_PROFILE.years,
    intro: site.intro || DEFAULT_PROFILE.intro,
    equipment: site.equipment || DEFAULT_PROFILE.equipment,
    services: site.services || DEFAULT_PROFILE.services,
    process: site.process || DEFAULT_PROFILE.process,
    wechat: site.wechat || DEFAULT_PROFILE.wechat,
    phone: site.phone || '',
    notice: site.notice || DEFAULT_PROFILE.notice
  };
}

// 反向：把内置默认内容拼成设计台同构的结构，供小程序内编辑
function buildDefaultSite() {
  return {
    brand: DEFAULT_PROFILE.brand,
    brandEn: DEFAULT_PROFILE.brand_en,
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
    packages: DEFAULT_PACKAGES.map((p) => ({
      name: p.name,
      price: p.price,
      unit: p.unit,
      desc: p.desc,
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

// 上传一张封面图到云存储，返回可长期使用的访问地址
async function uploadCover(tempPath, name) {
  const st = await cloud.getStorage();
  const path = 'site/covers/' + (name || Date.now()) + '.jpg';
  const up = await st.upload(path, tempPath);
  const fileID = (up && up.data && (up.data.path || up.data.id)) || path;
  const map = await cloud.signedUrlMap([fileID], 86400 * 365 * 3);
  return map[fileID] || fileID;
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
    popular: !!p.hot,
    order: i + 1
  }));
}

function toWorks(site) {
  if (!site || !site.works || !site.works.length) return null;
  return site.works.map((w, i) => ({
    work_id: w.id || 'w' + (i + 1),
    title: w.title,
    en: w.en || '',
    category: w.cat || '婚礼',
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
    work_id: 'garden',
    title: '花园序曲',
    en: 'GARDEN PRELUDE',
    category: '纯白',
    location: '花园酒店',
    shoot_date: '2026.08.21',
    desc: '一个人的晨，到出门前最后一眼',
    cover: CDN + 'A01.jpg',
    photos: set('A', ['01', '02', '03', '04', '05', '06', '07']),
    order: 1
  },
  {
    work_id: 'redveil',
    title: '红妆',
    en: 'RED VEIL',
    category: '红妆',
    location: '花园酒店',
    shoot_date: '2026.08.31',
    desc: '金线与红，一场东方的仪式感',
    cover: CDN + 'B01.jpg',
    photos: set('B', ['01', '02', '03', '04', '05', '06', '07']),
    order: 2
  },
  {
    work_id: 'leaving',
    title: '出阁',
    en: 'THE LEAVING',
    category: '出阁',
    location: '茂名 · 高州',
    shoot_date: '2026.11.16',
    desc: '从家门到车门，那一小段路最长',
    cover: CDN + 'C01.jpg',
    photos: set('C', ['01', '02', '03', '04', '05', '06', '07', '08']),
    order: 3
  },
  {
    work_id: 'feast',
    title: '喜宴',
    en: 'THE FEAST',
    category: '迎娶',
    location: '茂名 · 高州',
    shoot_date: '2026.11.24',
    desc: '人声、红色的纸屑、和不肯散场的午后',
    cover: CDN + 'D01.jpg',
    photos: set('D', ['01', '02', '03', '04', '05', '06', '07', '08']),
    order: 4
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
    { created_at: Date.now(), status: 'new' },
    payload || {}
  );
  return db.collection('leads').add(doc);
}

module.exports = {
  DEFAULT_PROFILE,
  DEFAULT_PACKAGES,
  DEFAULT_WORKS,
  getSite,
  buildDefaultSite,
  saveSite,
  uploadCover,
  getProfile,
  getPackages,
  getWorks,
  getWork,
  signPhotos,
  addLead
};
