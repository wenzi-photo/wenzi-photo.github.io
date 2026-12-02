// 云函数 getopenid：从调用上下文直接取当前用户 openid / unionid。
// 微信原生云开发通道，无需 AppSecret，前端也不用再传 wx.login 的 code。
const cloud = require('wx-server-sdk');

cloud.init();

exports.main = async () => {
  const ctx = cloud.getWXContext();
  return {
    openid: ctx.OPENID || '',
    unionid: ctx.UNIONID || '',
    appid: ctx.APPID || ''
  };
};
