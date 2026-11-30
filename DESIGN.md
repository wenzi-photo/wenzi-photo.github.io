# 设计台使用说明

## 两个入口

**改内容（对内）**
https://wenzi-photo-d5g7d8v4ld307c0af-1307328963.tcloudbaseapp.com/design.html

**看效果（对外）**
微信搜「蚊子婚礼跟拍」小程序，或扫开发者工具生成的预览码。

---

## 设计台怎么用

左边是编辑器，右边是手机预览，改一个字右边立刻变。

- **品牌**：中文名、英文名、主标题（支持回车换行）、副标
- **作品**：点开任意一组，可以改名字、分类、日期、地点，点小图就换封面
- **套餐**：改档位名、价格、包含项（每行一条）、赠品、勾选"设为主推"
- **关于**：简介正文、城市、年数、设备、服务、微信号

改完点右侧圆形按钮 **⇪**（棕色那个），等提示"已同步到小程序"，小程序里的内容就成了新版本，不用重新提交审核。

- **↓** 导出 `content.json`，备份用
- **↺** 恢复成默认内容

内容存在浏览器 localStorage，刷新不丢；同步后存在云端，换电脑打开也能拉到最新（拉取需手动改一次触发）。

---

## 小程序源码

`miniprogram/` 整个目录就是源码，用「微信开发者工具」打开即可。

```
app.json          8 个页面 + 4 个 tab
app.wxss          设计系统（色板 / 宋体 / 留白）
libs/cloud.js     CloudBase 单例
libs/data.js      内容层：优先读云端 site-content，读不到用内置默认
libs/store.js     选片状态共享
pages/index       首页
pages/gallery     作品集
pages/album       作品详情
pages/pricing     套餐
pages/contact     预约（写入 leads）
pages/about       关于
pages/select      客户选片（打星）
pages/viewer      全屏看图打分
```

**内容从哪来**：`libs/data.js` 的 `getSite()` 会去云端 `photos` 集合找 `event_id = 'site-content'` 的最新一条，取里面的 `payload`。找到就用云端内容，找不到就用文件里的 `DEFAULT_*` 兜底。所以断网、云端空了也不会白屏。

**照片放哪**：`work_photos/` 已部署到静态托管，路径形如
`https://wenzi-photo-d5g7d8v4ld307c0af-1307328963.tcloudbaseapp.com/work_photos/A01.jpg`
小程序 `<image src>` 可以直接加载，不需要配域名白名单。

---

## 换照片 / 加一组作品

1. 把新照片压到长边 1400、质量 82，命名成 `E01.jpg`、`E02.jpg`……
2. 放进 `work_photos/`，执行：
   ```
   tcb hosting deploy work_photos /work_photos -e wenzi-photo-d5g7d8v4ld307c0af
   ```
3. 设计台里手工加一组（或直接改 `design.html` 里的 `WORKS_RAW`），点 ⇪ 同步。

---

## 重新生成预览码

```
/Applications/wechatwebdevtools.app/Contents/MacOS/cli preview \
  --project /Users/mow/Documents/GitHub/wenzi-photo.github.io/miniprogram \
  --qr-format image --qr-output <项目内绝对路径>/qr.png
```

## 正式发布

微信开发者工具打开 `miniprogram/` → 上传 → 微信后台「版本管理」提交审核 → 通过后发布。
