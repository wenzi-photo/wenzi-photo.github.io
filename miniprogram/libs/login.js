// libs/login.js —— 换取当前微信 openid（独立 CloudBase 环境，不走原生 wx.cloud）
// 流程：wx.login 拿 code → js-sdk callFunction 调 getopenid → 云函数用 code 换 openid。
// 结果缓存到本地；失败原因写入诊断 storage，供后台编号状态行展示。
const cloud = require('./cloud');

const OPENID_KEY = 'wz_openid';
const DBG_KEY = 'wz_openid_dbg';

function setDbg(msg) {
  try { wx.setStorageSync(DBG_KEY, msg); } catch (e) {}
  return msg;
}

function wxLoginCode() {
  return new Promise((resolve, reject) => {
    wx.login({
      success: (r) => resolve((r && r.code) || ''),
      fail: (e) => reject(e)
    });
  });
}

async function fetchOpenid() {
  const cached = wx.getStorageSync(OPENID_KEY);
  if (cached) { setDbg('命中本地缓存编号'); return cached; }

  let code = '';
  try {
    code = await wxLoginCode();
  } catch (e) {
    return setDbg('wx.login 失败：' + String((e && e.errMsg) || e).slice(0, 120));
  }
  if (!code) return setDbg('wx.login 未拿到 code');

  try {
    await cloud.ready();
    const app = cloud.getApp();
    if (!app || typeof app.callFunction !== 'function') {
      return setDbg('js-sdk 实例未就绪，无法调用云函数');
    }
    const res = await app.callFunction({ name: 'getopenid', data: { code } });
    const result = res && res.result;
    const openid = (result && result.openid) || '';
    if (openid) {
      wx.setStorageSync(OPENID_KEY, openid);
      setDbg('成功取到编号');
      return openid;
    }
    setDbg('换取编号失败：' + JSON.stringify(result || res).slice(0, 120));
    return '';
  } catch (e) {
    setDbg('调用云函数失败：' + String((e && (e.errMsg || e.message)) || e).slice(0, 120));
    return '';
  }
}

function getOpenidDbg() {
  return wx.getStorageSync(DBG_KEY) || '';
}

function clearCached() {
  try { wx.removeStorageSync(OPENID_KEY); } catch (e) {}
}

module.exports = { fetchOpenid, getOpenidDbg, clearCached, OPENID_KEY };
