// 云函数 getopenid：用小程序 wx.login 拿到的 code 换取当前微信 openid / unionid。
// 本环境是独立 CloudBase（PG）环境，不接入原生 wx.cloud / getWXContext；
// 前端通过 @cloudbase/js-sdk 的 app.callFunction 调用本函数，参数为 { code }。
// AppID / AppSecret 走函数环境变量注入，不写进代码、不进仓库。
const https = require('https');

const WX_APPID = process.env.WX_APPID || '';
const WX_SECRET = process.env.WX_SECRET || '';

function jscode2session(code) {
  return new Promise((resolve, reject) => {
    const url =
      'https://api.weixin.qq.com/sns/jscode2session' +
      '?appid=' + WX_APPID +
      '&secret=' + WX_SECRET +
      '&js_code=' + code +
      '&grant_type=authorization_code';
    https.get(url, (res) => {
      let raw = '';
      res.on('data', (chunk) => { raw += chunk; });
      res.on('end', () => {
        try { resolve(JSON.parse(raw)); } catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

exports.main = async (event) => {
  const code = (event && event.code) || '';

  if (!WX_APPID || !WX_SECRET) {
    return { errcode: -1, errmsg: '函数环境变量 WX_APPID / WX_SECRET 未配置', openid: '' };
  }
  if (!code) {
    return { errcode: -2, errmsg: '缺少 code', openid: '' };
  }

  try {
    const session = await jscode2session(code);
    if (session.errcode) {
      return { errcode: session.errcode, errmsg: session.errmsg || '', openid: '' };
    }
    return { openid: session.openid || '', unionid: session.unionid || '' };
  } catch (e) {
    return { errcode: -3, errmsg: String((e && e.message) || e), openid: '' };
  }
};
