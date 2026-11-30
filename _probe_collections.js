// _probe_collections.js —— 探测新集合是否存在、能否读写
const cloudbase = require('/Users/mow/Documents/GitHub/wenzi-photo.github.io/miniprogram/node_modules/@cloudbase/js-sdk/dist/index.node.cjs.js');
const key = require('fs').readFileSync('/tmp/pk.txt', 'utf8').trim();

(async () => {
  const app = cloudbase.init({ env: 'wenzi-photo-d5g7d8v4ld307c0af', accessKey: key });
  try { await app.auth.anonymousAuthProvider().signIn(); } catch (e) { await app.auth.signInAnonymously(); }
  const db = app.database();

  for (const name of ['profile', 'packages', 'works', 'leads']) {
    try {
      const r = await db.collection(name).limit(1).get();
      console.log(name, '-> 读成功, 条数=' + ((r.data || []).length));
    } catch (e) {
      console.log(name, '-> 读失败:', String((e && e.message) || e).slice(0, 160));
    }
  }

  // 试写 leads
  try {
    const res = await db.collection('leads').add({
      name: '__probe__', contact: 'probe', created_at: Date.now(), status: 'test'
    });
    console.log('leads 写成功 id=' + JSON.stringify(res).slice(0, 80));
    // 立刻删掉
    try {
      const q = await db.collection('leads').where({ name: '__probe__' }).get();
      for (const d of (q.data || [])) await db.collection('leads').doc(d._id).remove();
      console.log('探针记录已清理');
    } catch (e2) { console.log('清理失败（需手动）:', String(e2.message || e2).slice(0, 100)); }
  } catch (e) {
    console.log('leads 写失败:', String((e && e.message) || e).slice(0, 200));
  }
})().catch((e) => console.error('FAIL', e && e.message));
