// libs/auth.js —— 管理员身份校验（openid 白名单）
// 小程序拿不到微信号本身，只能拿到 openid；白名单存在站点配置 admins 数组里。
// 取号走微信原生云函数 callFunction（见 libs/login.js）；仅白名单内的管理者 / 开发者可进入后台。
const data = require('./data');
const login = require('./login');

const ADMIN_KEY = 'admin_ok';

// 取当前微信 openid（云函数换取，结果缓存到本地）
function getOpenid() {
  return login.fetchOpenid();
}

function getOpenidDbg() {
  return login.getOpenidDbg();
}

// openid 形态：以 o 开头，字母数字下划线减号，约 28 位；微信号不满足该格式
function isOpenid(s) {
  return /^o[A-Za-z0-9_-]{19,39}$/.test(String(s || '').trim());
}

// 过滤掉历史误录的微信号等非 openid 项
function sanitizeAdmins(list) {
  return (Array.isArray(list) ? list : []).filter(isOpenid);
}

// 读云端白名单 openid 列表
async function getAdmins() {
  try {
    const site = await data.getSite(true);
    return sanitizeAdmins(site && site.admins);
  } catch (e) {
    return [];
  }
}

// 是否管理员：仅 openid 命中白名单（管理者 / 开发者）放行；其余一律不进入后台
async function checkAdmin() {
  const openid = await getOpenid();
  if (!openid) return false;
  const admins = await getAdmins();
  if (admins.indexOf(openid) >= 0) {
    markAdmin();
    return true;
  }
  return false;
}

// 标记本机已通过管理员校验（兼容旧页面的同步判断）
function markAdmin() {
  wx.setStorageSync(ADMIN_KEY, '1');
}

function clearAdmin() {
  wx.removeStorageSync(ADMIN_KEY);
}

module.exports = { isOpenid, getOpenid, getOpenidDbg, getAdmins, sanitizeAdmins, checkAdmin, markAdmin, clearAdmin };
