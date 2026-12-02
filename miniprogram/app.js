// app.js
App({
  globalData: {
    env: 'wenzi-photo-d5g7d8v4ld307c0af'
  },
  onLaunch() {
    if (!wx.cloud) {
      console.error('当前基础库不支持云开发，请升级微信或基础库');
      return;
    }
    wx.cloud.init({
      env: this.globalData.env,
      traceUser: true
    });
  }
});
