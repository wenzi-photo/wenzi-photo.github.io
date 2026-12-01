// libs/swipe.js —— 底部 tab 页左右手势：拖动跟随平移，松手回弹或切页
const TABS = [
  '/pages/index/index',
  '/pages/gallery/gallery',
  '/pages/pricing/pricing',
  '/pages/contact/contact',
  '/pages/mine/mine'
];

const THRESHOLD = 50; // 触发切页的横向距离（px）
const RATIO = 1.4;    // 横向位移需明显大于纵向
const BOUNDARY = 0.35; // 边界页拖动阻尼系数

function swipe(index) {
  let sx = 0;
  let sy = 0;
  let dragging = false;

  return {
    onTouchStart(e) {
      const t = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]);
      if (!t) return;
      sx = t.clientX;
      sy = t.clientY;
      dragging = true;
      this.setData({ swipeTransition: 'none' });
    },

    onTouchMove(e) {
      if (!dragging) return;
      const t = e.touches && e.touches[0];
      if (!t) return;
      let dx = t.clientX - sx;
      const dy = t.clientY - sy;
      // 纵向滚动优先，不跟随平移
      if (Math.abs(dy) > Math.abs(dx)) return;

      const atFirst = index === 0;
      const atLast = index === TABS.length - 1;
      if ((dx > 0 && atFirst) || (dx < 0 && atLast)) dx = dx * BOUNDARY;

      this.setData({ swipeX: dx });
    },

    onTouchEnd(e) {
      dragging = false;
      const t = e.changedTouches && e.changedTouches[0];
      if (!t) return;
      const dx = t.clientX - sx;
      const dy = t.clientY - sy;
      const winW = wx.getSystemInfoSync().windowWidth;

      let target = null;
      let outX = 0;
      if (Math.abs(dx) >= THRESHOLD && Math.abs(dx) >= Math.abs(dy) * RATIO) {
        if (dx < 0 && index < TABS.length - 1) {
          target = TABS[index + 1];
          outX = -winW;
        } else if (dx > 0 && index > 0) {
          target = TABS[index - 1];
          outX = winW;
        }
      }

      if (target) {
        this.setData({ swipeTransition: 'transform .25s ease', swipeX: outX });
        setTimeout(() => {
          wx.switchTab({ url: target });
          this.setData({ swipeX: 0, swipeTransition: 'none' });
        }, 250);
      } else {
        this.setData({ swipeTransition: 'transform .2s ease', swipeX: 0 });
      }
    },

    // 供横滑 scroll-view 阻止 touchend 冒泡，避免误触发页面切页
    noop() {}
  };
}

module.exports = { TABS, swipe };
