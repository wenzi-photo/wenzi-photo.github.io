// app.js
App({
  globalData: {
    env: "wenzi-photo-d5g7d8v4ld307c0af",
    // Publishable Key（anon 角色公钥，随小程序下发，不是保密密钥）
    accessKey: "eyJhbGciOiJSUzI1NiIsImtpZCI6IjYzNTFhOGEwLTdkNzgtNDhkYy1hYTNkLWQ4NDE2MDVmMWM4ZCJ9.eyJpc3MiOiJodHRwczovL3dlbnppLXBob3RvLWQ1ZzdkOHY0bGQzMDdjMGFmLmFwLXNoYW5naGFpLnRjYi1hcGkudGVuY2VudGNsb3VkYXBpLmNvbSIsInN1YiI6ImFub24iLCJhdWQiOiJ3ZW56aS1waG90by1kNWc3ZDh2NGxkMzA3YzBhZiIsImV4cCI6NDA5OTczNTg2MSwiaWF0IjoxNzk2MDUyNjYxLCJub25jZSI6IkUtc2JpczNkUWMta0tOUnJ2Tl8yd2ciLCJhdF9oYXNoIjoiRS1zYmlzM2RRYy1rS05ScnZOXzJ3ZyIsIm5hbWUiOiJBbm9ueW1vdXMiLCJzY29wZSI6ImFub255bW91cyIsInByb2plY3RfaWQiOiJ3ZW56aS1waG90by1kNWc3ZDh2NGxkMzA3YzBhZiIsIm1ldGEiOnsicGxhdGZvcm0iOiJQdWJsaXNoYWJsZUtleSJ9LCJyb2xlIjoiYW5vbiIsImlzX2Fub255bW91cyI6dHJ1ZSwiYXBwX21ldGFkYXRhIjp7InByb3ZpZGVyIjoiYW5vbnltb3VzIiwicHJvdmlkZXJzIjpbImFub255bW91cyJdfSwidXNlcl9tZXRhZGF0YSI6eyJuYW1lIjoiQW5vbnltb3VzIn0sInVzZXJfdHlwZSI6IiIsImNsaWVudF90eXBlIjoiY2xpZW50X3VzZXIiLCJpc19zeXN0ZW1fYWRtaW4iOmZhbHNlfQ.m52T92uY1jmHGFkJTWbDX2LZbxb7SgS-gXV-HYhWB0HDdqwb5ciq77D8tm8LN3094q9c6W_WmRW5MpSzFttIwtwTNaawTYQRxZunpYOqatQJYfH6Mc0I_VSAijdy8R0uzqq2RV1c9p2N3B8-umoSyns_dqosb26ihZJiH4t0K_HWwmLlOlNHIOoPeKmn3iAVTC9_ihl_SbseYqhhh1MotRLCx_f09WUNuKG3ll_Omc4x9BBY1sW788-_D9I65YRykuHQZNmjit4yTpQV6TT1SDvN6jRRVU--7Bx36xf6DtMFGQ9tz_sVpNz1lx7JIR1ZTer2hCAvBRDhpFIbGFnvcA",
    bucket: "photos",
    // 入选阈值兜底（真实值取场次的 threshold）
    defaultThreshold: 4
  },
  onLaunch() {
    if (wx.cloud) {
      try { wx.cloud.init({ env: this.globalData.env, traceUser: false }); }
      catch (e) { try { wx.setStorageSync('wz_openid_dbg', 'init 异常：' + (e && e.errMsg || e)); } catch (_) {} }
    } else {
      try { wx.setStorageSync('wz_openid_dbg', 'wx.cloud 不存在'); } catch (_) {}
    }
  }
});
