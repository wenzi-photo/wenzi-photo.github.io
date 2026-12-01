// libs/cloud.js —— CloudBase（PG 模式）单例封装
// 小程序端使用 @cloudbase/js-sdk（已内置微信小程序适配器），与网页共用同一套后端与调用写法
const mod = require('@cloudbase/js-sdk');
const cloudbase = (mod && mod.default) ? mod.default : mod;

let _app = null;
let _db = null;
let _storage = null;
let _ready = null;

// 取小程序全局 App 实例（必须在函数内部调用；模块加载阶段 App 尚未就绪）
function globalApp() {
  return (typeof getApp === 'function') ? getApp() : null;
}

function initApp() {
  const g = (globalApp() && globalApp().globalData) || {};
  const opt = { env: g.env };
  if (g.accessKey) opt.accessKey = g.accessKey;
  return cloudbase.init(opt);
}

async function signIn(a) {
  // 兼容不同小版本：匿名登录 provider 与旧方法
  try {
    if (a && a.anonymousAuthProvider) {
      await a.anonymousAuthProvider().signIn();
      return;
    }
  } catch (e) {
    console.warn('[cloudbase] anonymousAuthProvider 失败，尝试兜底', e);
  }
  if (a && a.signInAnonymously) {
    await a.signInAnonymously();
  }
}

function ready() {
  if (_ready) return _ready;
  _ready = (async () => {
    const g = (globalApp() && globalApp().globalData) || {};
    _app = initApp();

    let auth = null;
    try {
      auth = _app.auth();
    } catch (e) {
      console.warn('[cloudbase] auth 初始化异常', e);
    }
    try {
      await signIn(auth);
    } catch (e) {
      console.warn('[cloudbase] 匿名登录失败，继续以匿名身份访问', e);
    }

    _db = _app.database();
    _storage = _app.storage.from(g.bucket);
    return _db;
  })();
  return _ready;
}

async function getDB() {
  return ready();
}

// 返回已初始化的 js-sdk 实例（用于 callFunction 等）；需先 await ready()
function sdkApp() {
  return _app;
}

async function getStorage() {
  await ready();
  return _storage;
}

// 批量把对象路径换成 1 小时签名链接：path -> url
async function signedUrlMap(paths, expires) {
  const out = {};
  const list = (paths || []).filter(Boolean);
  if (!list.length) return out;
  const st = await getStorage();
  const res = await st.createSignedUrls(list, expires || 3600);
  const arr = (res && res.data) || [];
  arr.forEach((it) => {
    const key = it.path || it.fileID || it.id || it.key || it.name;
    out[key] = it.fullSignedURL || it.signedUrl || it.publicUrl || it.url || '';
  });
  return out;
}

module.exports = { getDB, getStorage, signedUrlMap, ready, getApp: sdkApp };
