// libs/auth.js —— 管理员身份校验（openid 白名单 + 口令兜底）
// 小程序拿不到微信号本身，只能拿到 openid；白名单存在站点配置 admins 数组里。
// 云函数未部署 / 调用失败时，回退旧口令门禁，避免把现有管理员锁在后台外。
const data = require('./data');

const PWD = '8888';
const OPENID_KEY = 'wz_openid';
const ADMIN_KEY = 'admin_ok';
const DBG_KEY = 'wz_openid_dbg';

function setDbg(msg) {
  try { wx.setStorageSync(DBG_KEY, msg); } catch (e) {}
  return msg;
}

// 取当前微信 openid（云函数换取，结果缓存到本地）
function getOpenid() {
  const cached = wx.getStorageSync(OPENID_KEY);
  if (cached) { setDbg('命中本地缓存编号'); return Promise.resolve(cached); }
  if (typeof wx.cloud === 'undefined' || !wx.cloud) {
    return Promise.resolve(setDbg('wx.cloud 不存在：云开发未初始化'));
  }
  return wx.cloud.callFunction({ name: 'getopenid' })
    .then((res) => {
      const result = res && res.result;
      const openid = (result && result.openid) || '';
      if (openid) {
        wx.setStorageSync(OPENID_KEY, openid);
        setDbg('成功取到编号');
      } else {
        setDbg('调用成功但编号为空：' + JSON.stringify(result || res).slice(0, 120));
      }
      return openid;
    })
    .catch((err) => {
      const msg = (err && (err.errMsg || err.message)) || JSON.stringify(err);
      setDbg('调用云函数失败：' + String(msg).slice(0, 120));
      return '';
    });
}

function getOpenidDbg() {
  return wx.getStorageSync(DBG_KEY) || '';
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

// 是否管理员：白名单命中放行；取不到 openid 时回退口令门禁
async function checkAdmin() {
  const openid = await getOpenid();
  if (openid) {
    const admins = await getAdmins();
    if (admins.indexOf(openid) >= 0) {
      markAdmin();
      return true;
    }
    return false;
  }
  return wx.getStorageSync(ADMIN_KEY) === PWD;
}

// 标记本机已通过管理员校验（兼容旧页面的同步判断）
function markAdmin() {
  wx.setStorageSync(ADMIN_KEY, PWD);
}

function clearAdmin() {
  wx.removeStorageSync(ADMIN_KEY);
}

function checkPwd(pwd) {
  return String(pwd || '').trim() === PWD;
}

module.exports = { PWD, isOpenid, getOpenid, getOpenidDbg, getAdmins, sanitizeAdmins, checkAdmin, markAdmin, clearAdmin, checkPwd };
