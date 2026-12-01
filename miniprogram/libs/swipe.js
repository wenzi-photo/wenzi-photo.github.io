// libs/swipe.js —— 底部 tab 页左右手势切换（轻量：松手切相邻页，不做跟手拖动）
const TABS = [
  '/pages/index/index',
  '/pages/gallery/gallery',
  '/pages/pricing/pricing',
  '/pages/contact/contact',
  '/pages/mine/mine'
];

const THRESHOLD = 50; // 横向滑动距离（px）
const RATIO = 1.4;    // 横向位移需明显大于纵向，避免上下滚动误触发

function swipe(index) {
  let sx = 0;
  let sy = 0;

  return {
    onTouchStart(e) {
      const t = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]);
      if (!t) return;
      sx = t.clientX;
      sy = t.clientY;
    },
    onTouchEnd(e) {
      const t = e.changedTouches && e.changedTouches[0];
      if (!t) return;
      const dx = t.clientX - sx;
      const dy = t.clientY - sy;
      if (Math.abs(dx) < THRESHOLD) return;
      if (Math.abs(dx) < Math.abs(dy) * RATIO) return;

      let target = null;
      if (dx < 0 && index < TABS.length - 1) target = TABS[index + 1]; // 左滑：下一页
      else if (dx > 0 && index > 0) target = TABS[index - 1];          // 右滑：上一页
      if (target) wx.switchTab({ url: target });
    },
    // 供横滑 scroll-view 阻止 touchend 冒泡，避免误触发页面切页
    noop() {}
  };
}

module.exports = { TABS, swipe };
