/* ============================================================
 * 公共配置 —— 选片页 select.html 与后台 admin.html 共用
 * 开通云开发后，只需要改这一个文件里的几项。
 * ============================================================ */

var CONFIG = {
  /* 腾讯云开发 CloudBase：环境 ID 与 Publishable Key（控制台获取，见 SETUP.md） */
  env: "your-env-id",
  accessKey: "your-publishable-key",

  /* 数据库集合（表）名，控制台里建同名集合即可 */
  collection: "selections",

  /* 后台 admin.html 进入口令（前端兜底，防止路人翻到；改一个你自己记得住的） */
  adminPassword: "8888",

  /* 当前这场婚礼的信息：换新人时改这里 + 选片页图片清单 */
  event: {
    id: "li-chen-2026",
    title: "李先生 & 陈小姐 · 婚礼原片",
    deadline: "2026 年 12 月 7 日"
  }
};

/* ---------- 以下一般不用改 ---------- */

var _cloudApp = null;
var _cloudDB = null;
var _cloudReady = null;

/* 初始化 CloudBase 并匿名登录，返回数据库引用（单例，多次调用只初始化一次） */
async function getDB() {
  if (_cloudDB) return _cloudDB;
  if (_cloudReady) return _cloudReady;

  _cloudReady = (async function () {
    if (typeof cloudbase === "undefined") {
      throw new Error("CloudBase SDK 未加载");
    }
    _cloudApp = cloudbase.init({
      env: CONFIG.env,
      accessKey: CONFIG.accessKey
    });
    try {
      var auth = _cloudApp.auth();
      if (auth && auth.anonymousAuthProvider) {
        await auth.anonymousAuthProvider().signIn();
      } else if (auth && auth.signInAnonymously) {
        await auth.signInAnonymously();
      }
    } catch (e) {
      console.warn("匿名登录跳过：", e);
    }
    _cloudDB = _cloudApp.database();
    return _cloudDB;
  })();

  return _cloudReady;
}

/* 把时间戳格式化成可读时间 */
function fmtTime(ts) {
  if (!ts) return "";
  var d = new Date(ts);
  if (isNaN(d.getTime())) return String(ts);
  function p(n) { return n < 10 ? "0" + n : "" + n; }
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) +
    " " + p(d.getHours()) + ":" + p(d.getMinutes());
}

/* 生成可复制的选片清单文本：编号与电脑源文件主名一一对应 */
function buildPickText(eventTitle, clientName, picks, note) {
  var lines = [
    "【选片清单】",
    "场次：" + eventTitle,
    clientName ? "客户：" + clientName : "",
    "已选 " + picks.length + " 张：",
    picks.join("、")
  ];
  if (note) lines.push("留言：" + note);
  return lines.filter(function (l) { return l !== ""; }).join("\n");
}
