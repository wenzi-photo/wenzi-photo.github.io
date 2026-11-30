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

const cache = { profile: null, packages: null, works: null, ts: 0 };
const TTL = 5 * 60 * 1000;

function fresh() {
  return Date.now() - cache.ts < TTL;
}

async function getProfile(force) {
  if (!force && cache.profile && fresh()) return cache.profile;
  try {
    const db = await cloud.getDB();
    const r = await db.collection('profile').where({ key: 'main' }).get();
    const rec = (r.data || [])[0];
    if (rec) {
      const merged = Object.assign({}, DEFAULT_PROFILE, rec);
      cache.profile = merged;
      cache.ts = Date.now();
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
  try {
    const db = await cloud.getDB();
    const r = await db.collection('packages').orderBy('order', 'asc').get();
    const list = (r.data || []).filter((x) => x && x.name);
    if (list.length) {
      cache.packages = list;
      cache.ts = Date.now();
      return list;
    }
  } catch (e) {
    console.warn('[data] packages 读取失败，用默认内容', e);
  }
  cache.packages = DEFAULT_PACKAGES;
  return DEFAULT_PACKAGES;
}

// 没有单独维护作品时，直接把「场次」当成一套作品，上传新婚礼即自动上架
async function buildFromAlbums() {
  const db = await cloud.getDB();
  const alb = await db.collection('albums').get();
  const albums = (alb.data || []).filter((a) => a && a.event_id);
  if (!albums.length) return [];
  const ph = await db.collection('photos').orderBy('order', 'asc').get();
  const all = (ph.data || []).filter((p) => p && p.path);
  return albums
    .map((a) => {
      const ps = all.filter((p) => p.event_id === a.event_id).map((p) => p.path);
      return {
        work_id: 'ev:' + a.event_id,
        source_event: a.event_id,
        title: a.title || '婚礼跟拍',
        category: '婚礼',
        location: '',
        shoot_date: '',
        desc: ps.length ? '共 ' + ps.length + ' 张' : '',
        cover: ps[0] || '',
        photos: ps,
        order: 0
      };
    })
    .filter((w) => w.photos.length && w.title !== '联调测试');
}

async function getWorks(force) {
  if (!force && cache.works && fresh()) return cache.works;
  try {
    const db = await cloud.getDB();
    const r = await db.collection('works').orderBy('order', 'asc').get();
    const list = (r.data || []).filter((x) => x && x.work_id && x.published !== false);
    if (list.length) {
      cache.works = list;
      cache.ts = Date.now();
      return list;
    }
  } catch (e) {
    console.warn('[data] works 读取失败，改为从场次生成', e);
  }
  let auto = [];
  try {
    auto = await buildFromAlbums();
  } catch (e) {
    console.warn('[data] 场次生成作品失败', e);
  }
  cache.works = auto;
  cache.ts = Date.now();
  return auto;
}

async function getWork(workId) {
  const list = await getWorks();
  const hit = list.filter((w) => w.work_id === workId)[0];
  if (hit) return hit;
  try {
    const db = await cloud.getDB();
    const r = await db.collection('works').where({ work_id: workId }).get();
    const doc = (r.data || [])[0];
    if (doc) return doc;
  } catch (e) { /* ignore */ }
  // ev:xxx 直接按场次拼
  if (workId.indexOf('ev:') === 0) {
    const ev = workId.slice(3);
    const all = await buildFromAlbums();
    return all.filter((w) => w.source_event === ev)[0] || null;
  }
  return null;
}

// 作品照片：存的是云存储对象路径，批量换签名链接
async function signPhotos(paths, expires) {
  const list = (paths || []).filter(Boolean);
  if (!list.length) return [];
  try {
    const map = await cloud.signedUrlMap(list, expires || 3600);
    return list.map((p) => map[p] || '');
  } catch (e) {
    console.warn('[data] 签名链接失败', e);
    return list.map(() => '');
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
  getProfile,
  getPackages,
  getWorks,
  getWork,
  signPhotos,
  addLead
};
