# 选片系统搭建与使用说明

整套功能都在**一个网页** `select.html` 里，两个视图（顶部标签切换）：

| 视图 | 入口 | 作用 |
| --- | --- | --- |
| 客户选片 | `select.html?e=<场次编号>` | 客户逐张翻看，打 1-5 星，提交评分（`#/event/<场次编号>` 旧格式仍兼容） |
| 摄影师后台 | `select.html#/admin` | 口令进入：建场次、上传照片、管理照片、看评分、导出精选 |

| 文件 | 作用 |
| --- | --- |
| `select.html` | 选片 + 后台全部功能，配置在文件顶部 `CONFIG` |
| `cloudbase.full.js` | CloudBase v3 SDK 自托管副本（网页内相对引用，不要删） |
| `delivery.html` | 成片交付页（独立使用，未接评分架构） |
| `tools/match_source.py` | 本地脚本：按精选编号把电脑原图挑出来复制到一起 |

**默认规则**（可在代码/后台调整）：上传时自动压缩成宽边 1600 的预览图再传云端，原图仍留电脑；达到 **4 星**自动归入精选；编号与电脑源照片主名一一对应。

---

## 〇、当前部署形态（方案 A）

- 后端：腾讯云开发 CloudBase，**PostgreSQL（PG）模式**，环境 ID `wenzi-photo-d5g7d8v4ld307c0af`，地域上海，免费体验版（有效期至 2027-05-31）。
- 网页：部署在 CloudBase **静态网站托管**，用平台默认域名，不再走 GitHub Pages。
  - 选片页：`https://wenzi-photo-d5g7d8v4ld307c0af-1307328963.tcloudbaseapp.com/select.html`
  - 后台：同地址后加 `#/admin`
- 数据库：PG 下的文档型插件（pgdoc），三个集合 `albums`、`photos`、`ratings`。
- 云存储：业务桶 `photos`，对象路径 `albums/<场次编号>/<编号>.jpg`。
- 鉴权：匿名登录；前端 `accessKey` 是 Publishable Key（anon 角色 JWT，本就随页面下发，属前端公钥，不是保密密钥）。

> 说明：免费体验版无法把自定义域名加入 Web 安全域名白名单，GitHub Pages 域名直连会被网关跨域拦截；因此页面和 SDK 都放在同一静态托管域名下，同源无跨域问题。

## 一、第一次开通（只做一次，已完成可备查）

1. 新建 CloudBase 免费体验环境（PG 模式、上海），复制**环境 ID**，回填到 `select.html` 的 `CONFIG.env`。
2. 「API Key 配置」生成 **Publishable Key**，回填到 `CONFIG.accessKey`。
3. 开启**匿名登录**：身份认证 → 登录方式里打开匿名登录。
4. 建三个 pgdoc 集合：`albums`、`photos`、`ratings`（名字与 `CONFIG.collections` 一致）。
5. 云存储建业务桶 `photos`（私有，MIME 白名单 `image/jpeg, image/png, image/webp`）。
6. 配置存储 **RLS 策略**（见下节，私有桶默认拒绝所有访问，必须放行后才能上传/看图）。

### 存储 RLS 策略（PG 模式，备查/重建）

私有桶未配策略时，匿名身份的读写全部被默认拒绝。在控制台 SQL 编辑器（PostgreSQL → SQL 编辑器）以管理员身份执行下列语句，放行 `photos` 桶的匿名/登录角色读写：

```sql
-- 桶元数据可读
CREATE POLICY photos_buckets_read ON storage.buckets
  FOR SELECT TO anon, authenticated
  USING (id = 'photos');

-- 对象读取（下载 / 生成签名链接 / 列目录）
CREATE POLICY photos_objects_read ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'photos');

-- 对象新建（上传）
CREATE POLICY photos_objects_insert ON storage.objects
  FOR INSERT TO anon, authenticated
  WITH CHECK (bucket_id = 'photos');

-- 对象覆盖（upsert 重传）
CREATE POLICY photos_objects_update ON storage.objects
  FOR UPDATE TO anon, authenticated
  USING (bucket_id = 'photos')
  WITH CHECK (bucket_id = 'photos');

-- 对象删除
CREATE POLICY photos_objects_delete ON storage.objects
  FOR DELETE TO anon, authenticated
  USING (bucket_id = 'photos');
```

> 表级 GRANT 平台已统一放开，只需写 RLS，不用再 `GRANT`。策略按桶名放行、不按登录用户分目录：本场景单人自用，后台与客户都走匿名角色。

## 二、填写配置

打开 `select.html` 顶部 `CONFIG`：

```js
env: "环境 ID",
accessKey: "Publishable Key",
storageBucket: "photos",
adminPassword: "后台口令，改成你自己的",
defaultThreshold: 4,            // 入选星级阈值
compressMaxWidth: 1600,        // 预览图压缩宽边
compressQuality: 0.82
```

### 上线发布

1. 控制台 →「静态网站托管 → 文件管理」，上传：`select.html`、`cloudbase.full.js`（`delivery.html` 按需）。保持相对路径 `./cloudbase.full.js` 不变。
2. 本地源码在 GitHub 仓库 `wenzi-photo.github.io`，改动后用 **GitHub Desktop** Commit → Push origin（命令行暂无登录凭证，不能直接 push）。
3. 根路径 `/` 目前不会自动打开选片页；入口统一用 `/select.html`。需要域名根路径直接进选片页时，可在托管里补一个 `index.html` 跳转，或把选片页命名为 `index.html`（注意别覆盖既有接单主页）。

## 三、日常使用流程

1. **建场次**：后台 →「新建场次」填标题，系统生成场次编号；「复制客户链接」发给新人。
2. **上传照片**：进入该场次管理，把照片文件夹拖进上传区（或点选）。网页自动压缩成预览图上传，文件名主名就是编号。
3. **客户打分**：新人打开链接，逐张翻看打 1-5 星，提交后写入云端；后台可见评分。
4. **后台处理**：
   - 改场次标题、入选阈值；上传后可删照片、上移/下移调整顺序、补传；
   - 查看每份评分：精选张数、编号清单；标记已确认、删除记录；
   - 「导出全部精选 CSV」打包所有场次。

## 四、把精选原图从电脑挑出来

1. 后台导出精选 CSV（或复制清单存成 `.txt`，每行一个编号）。
2. 终端运行：

```bash
cd ~/Documents/GitHub/wenzi-photo.github.io/tools
python3 match_source.py ../../../精选汇总.csv /Users/mow/Photos/2026-12-01婚礼
```

第二个参数是源照片文件夹；加 `-o 输出文件夹` 指定目录，默认存 `选片_导出/`。脚本按主名匹配 `DSC_0001.jpg` / `DSC_0001.CR3` 等。

## 五、数据结构（备查）

- `albums`：`event_id`、`title`、`threshold`（入选阈值）、`created_at`
- `photos`：`event_id`、`code`（编号主名）、`fileID`（PG 存储对象路径，即 `albums/<event_id>/<code>.jpg`）、`order`、`added_at`
- `ratings`：`event_id`、`title`、`ratings`（`[{code, star}]`）、`picks`（精选编号）、`submitted_at`、`status`

照片只在云端存对象路径，访问时临时换签名链接（有效期 1 小时），不存永久图片地址。

## 六、注意事项（局限与安全边界）

- 后台口令 `adminPassword` 只在浏览器前端兜底，**不构成云身份**；别公开后台链接。
- 当前 RLS 对匿名角色放开了 `photos` 桶的读写删：知道后台口令或后台链接的人，理论上都能上传/删除。单人自用阶段可接受；若以后要收紧，可把写/删策略改为按登录用户或仅后台云函数持有，客户侧只留读。
- 免费额度对预览图够用；原图不传云端，靠本地脚本按编号匹配。
- 网页读不到你电脑硬盘，挑原图最后一步由本地脚本完成。
- 删除场次不会自动清理云存储里的图片文件；如需释放空间，到云存储控制台手动删除对应 `albums/<event_id>/` 目录。
- 体验版的存储容量、请求频次限额以控制台「套餐用量」为准。
