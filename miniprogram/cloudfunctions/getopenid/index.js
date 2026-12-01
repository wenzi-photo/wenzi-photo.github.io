// 云函数 getopenid：返回当前调用微信的 openid（服务端换取，前端拿不到微信号本身）
const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async () => {
  const ctx = cloud.getWXContext();
  return {
    openid: ctx.OPENID || '',
    unionid: ctx.UNIONID || ''
  };
};
