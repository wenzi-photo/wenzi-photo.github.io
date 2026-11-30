// libs/store.js —— 选片状态在「网格页」和「大图页」之间共享
// 两页都从这里读写，避免来回传大数组。
const state = {
  eventId: '',
  title: '',
  threshold: 4,
  photos: [],   // { code, path, url, star, hide }
  submitted: false,
  dirty: false  // 大图页改过星级，回到网格页需要重算
};

function reset(eventId, title, threshold, photos, submitted) {
  state.eventId = eventId || '';
  state.title = title || '';
  state.threshold = threshold || 4;
  state.photos = photos || [];
  state.submitted = !!submitted;
  state.dirty = false;
}

function setStar(code, star) {
  const p = state.photos.filter((x) => x.code === code)[0];
  if (!p) return null;
  p.star = star;
  state.dirty = true;
  return p.star;
}

function count() {
  const t = state.threshold;
  let rated = 0;
  let picks = 0;
  state.photos.forEach((p) => {
    if (p.star > 0) rated += 1;
    if (p.star >= t) picks += 1;
  });
  return { rated, picks, total: state.photos.length };
}

function markSubmitted() {
  state.submitted = true;
}

module.exports = { state, reset, setStar, count, markSubmitted };
