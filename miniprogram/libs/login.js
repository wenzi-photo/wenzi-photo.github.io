// libs/login.js —— 换取当前微信 openid（微信原生云开发通道）
// 流程：wx.cloud.callFunction 调 getopenid → 云函数用 getWXContext 取 OPENID。
// 结果缓存到本地；失败原因写入诊断 storage，供后台编号状态行展示。

const OPENID_KEY = 'wz_openid';
const DBG_KEY = 'wz_openid_dbg';

function setDbg(msg) {
  try { wx.setStorageSync(DBG_KEY, msg); } catch (e) {}
  return msg;
}

async function fetchOpenid() {
  const cached = wx.getStorageSync(OPENID_KEY);
  if (cached) { setDbg('命中本地缓存编号'); return cached; }

  try {
    const res = await wx.cloud.callFunction({ name: 'getopenid' });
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
