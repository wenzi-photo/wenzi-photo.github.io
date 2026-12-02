// _test_logic.js —— 用 Node 模拟小程序运行时，验证选片页核心逻辑（不进 IDE 也能跑）
const fs = require('fs');
const path = require('path');
const Module = require('module');

const ROOT = path.resolve(__dirname, '..');

// ---------- mock 云层 ----------
const CLOUD = { albums: [], photos: [], rating: null, failUpload: false };
const mockCloud = {
  async getDB() {
    return {
      collection(name) {
        return {
          where(q) {
            return {
              async get() {
                if (name === 'albums') return { data: CLOUD.albums.filter((a) => a.event_id === q.event_id) };
                if (name === 'photos') return { data: CLOUD.photos.filter((p) => p.event_id === q.event_id) };
                if (name === 'ratings') return { data: CLOUD.rating ? [CLOUD.rating] : [] };
                return { data: [] };
              },
              orderBy() {
                return {
                  async get() {
                    const list = CLOUD.photos.filter((p) => p.event_id === q.event_id);
                    list.sort((a, b) => (a.order || 0) - (b.order || 0));
                    return { data: list };
                  }
                };
              }
            };
          },
          async add(doc) {
            if (doc.event_id && doc.ratings) CLOUD.rating = Object.assign({ _id: 'r1' }, doc);
            return { id: 'r1' };
          },
          doc(id) {
            return {
              async update(doc) { CLOUD.rating = Object.assign({ _id: id }, doc); return { updated: 1 }; }
            };
          }
        };
      }
    };
  },
  async signedUrlMap(paths) {
    const m = {};
    (paths || []).forEach((p) => { m[p] = 'https://cdn.example.com/' + p; });
    return m;
  }
};

// ---------- 拦截 require('../../libs/cloud') ----------
const origResolve = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
  if (request.endsWith('libs/cloud')) {
    return path.join(ROOT, '_mock_cloud.js');
  }
  return origResolve.call(this, request, ...rest);
};
fs.writeFileSync(path.join(ROOT, '_mock_cloud.js'), 'module.exports = global.__MOCK_CLOUD__;');

// ---------- mock 小程序运行时 ----------
const calls = { toast: [], modal: [], title: [], loading: 0 };
let pageDef = null;

global.__MOCK_CLOUD__ = mockCloud;
global.getApp = () => ({ globalData: { env: 'e', accessKey: 'k', bucket: 'photos', defaultThreshold: 4 } });
global.Page = (def) => { pageDef = def; };
global.wx = {
  setNavigationBarTitle: (o) => calls.title.push(o.title),
  showToast: (o) => calls.toast.push(o.title),
  showModal: (o) => calls.modal.push(o.title + '|' + o.content),
  showLoading: () => { calls.loading += 1; },
  hideLoading: () => { calls.loading -= 1; },
  previewImage: () => {},
  redirectTo: () => {},
  navigateTo: () => {}
};

// ---------- 载入页面 ----------
require(path.join(ROOT, 'pages/select/select.js'));

function makePage(def) {
  const page = Object.assign({}, def);
  page.data = JSON.parse(JSON.stringify(def.data || {}));
  page.setData = function (patch, cb) {
    Object.keys(patch).forEach((k) => {
      const m = k.match(/^([A-Za-z0-9_]+)\[(\d+)\]\.([A-Za-z0-9_]+)$/);
      if (m) {
        const arr = page.data[m[1]];
        if (arr && arr[Number(m[2])]) arr[Number(m[2])][m[3]] = patch[k];
      } else {
        page.data[k] = patch[k];
      }
    });
    if (cb) cb();
  };
  return page;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass += 1; console.log('  ok   ' + name); }
  else { fail += 1; console.log('  FAIL ' + name + (extra ? ' -> ' + extra : '')); }
}

(async () => {
  // 准备数据：6 张照片，已有 2 条评分
  CLOUD.albums = [{ event_id: 'ev-test', title: '联调测试', threshold: 4 }];
  CLOUD.photos = Array.from({ length: 6 }, (_, i) => ({
    event_id: 'ev-test', code: 'IMG_410' + i, fileID: 'albums/ev-test/IMG_410' + i + '.jpg', order: i
  }));
  CLOUD.rating = null;

  console.log('\n[1] 首次进入：加载场次与照片');
  const page = makePage(pageDef);
  await page.onLoad({ event: 'ev-test' });
  await sleep(300);
  check('标题取自场次', page.data.title === '联调测试', page.data.title);
  check('照片数量 6', page.data.photos.length === 6, page.data.photos.length);
  check('全部填了图片链接', page.data.photos.every((p) => !!p.url));
  check('初始星级为 0', page.data.photos.every((p) => p.star === 0));
  check('已评计数 0', page.data.ratedCount === 0, page.data.ratedCount);

  console.log('\n[2] 卡片点星');
  page.onStar({ currentTarget: { dataset: { idx: 0, star: 3 } } });
  await sleep(50);
  check('第1张变 3 星', page.data.photos[0].star === 3, page.data.photos[0].star);
  check('已评计数 1', page.data.ratedCount === 1, page.data.ratedCount);
  check('精选计数 0（未达 4 星）', page.data.picksCount === 0, page.data.picksCount);

  page.onStar({ currentTarget: { dataset: { idx: 1, star: 5 } } });
  await sleep(50);
  check('第2张 5 星', page.data.photos[1].star === 5);
  check('精选计数 1', page.data.picksCount === 1, page.data.picksCount);

  console.log('\n[3] 再点同一颗星取消');
  page.onStar({ currentTarget: { dataset: { idx: 0, star: 3 } } });
  await sleep(50);
  check('第1张回到 0 星', page.data.photos[0].star === 0, page.data.photos[0].star);
  check('已评计数回到 1', page.data.ratedCount === 1, page.data.ratedCount);

  console.log('\n[4] 筛选：精选');
  page.onStar({ currentTarget: { dataset: { idx: 0, star: 4 } } });
  page.onFilter({ currentTarget: { dataset: { filter: 'good' } } });
  await sleep(50);
  const visible = page.data.photos.filter((p) => !p.hide);
  check('精选视图只剩 2 张（4星 + 5星）', visible.length === 2, visible.length);

  console.log('\n[5] 提交评分');
  await page.onSubmit();
  await sleep(200);
  check('写入了云端记录', !!CLOUD.rating);
  check('记录含 2 条评分', CLOUD.rating && CLOUD.rating.ratings.length === 2, CLOUD.rating && CLOUD.rating.ratings.length);
  check('精选编号正确', CLOUD.rating && CLOUD.rating.picks.join(',') === 'IMG_4100,IMG_4101', CLOUD.rating && CLOUD.rating.picks.join(','));
  check('状态标记已提交', page.data.submitted === true);
  check('弹出结果提示', calls.modal.length === 1);

  console.log('\n[6] 再次进入：云端回填、可改分重交');
  const page2 = makePage(pageDef);
  await page2.onLoad({ event: 'ev-test' });
  await sleep(300);
  check('回填第1张 4 星', page2.data.photos[0].star === 4, page2.data.photos[0].star);
  check('回填第2张 5 星', page2.data.photos[1].star === 5);
  check('标记为已提交', page2.data.submitted === true);
  check('已评计数 2', page2.data.ratedCount === 2, page2.data.ratedCount);

  page2.onStar({ currentTarget: { dataset: { idx: 2, star: 5 } } });
  await page2.onSubmit();
  await sleep(200);
  check('重交后记录变 3 条', CLOUD.rating && CLOUD.rating.ratings.length === 3, CLOUD.rating && CLOUD.rating.ratings.length);
  check('没有产生第二条记录', CLOUD.rating && CLOUD.rating._id === 'r1');

  console.log('\n[7] 异常：场次不存在');
  const page3 = makePage(pageDef);
  await page3.onLoad({ event: 'ev-nope' });
  await sleep(100);
  check('给出场次失效提示', /不存在|失效/.test(page3.data.errMsg), page3.data.errMsg);

  console.log('\n[8] 异常：无参数进入');
  const page4 = makePage(pageDef);
  await page4.onLoad({});
  await sleep(50);
  check('提示缺少场次编号', /还没发给你|场次编号/.test(page4.data.errMsg), page4.data.errMsg);

  // 清理 mock 文件
  try { fs.unlinkSync(path.join(ROOT, '_mock_cloud.js')); } catch (e) {}

  console.log('\n==== 结果：通过 ' + pass + ' 项，失败 ' + fail + ' 项 ====');
  process.exit(fail ? 1 : 0);
})();
