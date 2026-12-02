// libs/cloud.js —— 微信原生云开发封装（wx.cloud）
// 数据库 / 存储 / 云函数均走微信私有通道，不再使用 @cloudbase/js-sdk 与匿名登录。

let _db = null;

function ready() {
  if (_db) return Promise.resolve(_db);
  // wx.cloud.init 已在 app.js onLaunch 完成；这里懒取数据库实例
  _db = wx.cloud.database();
  return Promise.resolve(_db);
}

async function getDB() {
  return ready();
}

// 原生 wx.cloud 不暴露 storage() 子模块；上传/下载/换链直接调用
// wx.cloud.uploadFile / downloadFile / getTempFileURL。保留占位以兼容旧引用。
async function getStorage() {
  return null;
}

// 兼容旧调用：原生通道下图片以 fileID 直接填 <image src>，无需批量换签名链接。
// 原样回传，读取侧按需判断 fileID / http / 相对路径。
async function signedUrlMap(paths) {
  const out = {};
  (paths || []).filter(Boolean).forEach((p) => { out[p] = p; });
  return out;
}

// 返回 wx.cloud 实例（供 callFunction 等调用）
function getCloud() {
  return wx.cloud;
}

module.exports = { getDB, getStorage, signedUrlMap, ready, getApp: getCloud };
