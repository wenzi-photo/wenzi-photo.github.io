// components/panes/gallery —— 作品集内容组件
const data = require('../../../libs/data');
const app = getApp();

// 作品牛小程序：AppID、分享页路径，以及兜底 H5 链接
const ZPN_APPID = 'wxc146ea0b70c7793d';
const ZPN_PATH = 'pages/share/index/index?share_id=57473cf0cfa34fef7386dec97990ab5f';
const ZPN_URL = 'https://m.zuopinniu.com/s/57473cf0cfa34fef7386dec97990ab5f';

Component({
  options: { styleIsolation: 'apply-shared' },
  data: {
    loading: true,
    cats: ['全部'],
    showCats: false,
    activeCat: '全部',
    all: [],
    list: [],
    entryPricingImg: '',
    entryWorksImg: '',
    worksSlides: []
  },

  lifetimes: {
    attached() {
      this.load();
    }
  },

  methods: {
    noop() {},

    // 宿主切回本页时处理分类回跳 / 刷新
    refresh() {
      const cat = app.globalData.galleryCategory;
      if (cat) {
        app.globalData.galleryCategory = '';
        const has = this.data.cats.indexOf(cat) >= 0;
        this.setData({ activeCat: has ? cat : '全部' });
        this.apply();
      } else {
        // 切回作品页时强制重读云端，后台改动及时反映
        this.load(true);
      }
    },

    async load(force) {
      this.setData({ loading: !force });
      try {
        const [works, profile] = await Promise.all([data.getWorks(force), data.getProfile(force)]);
        const covers = works.map((w) => w.cover).filter(Boolean);
        let map = {};
        if (covers.length) {
          const urls = await data.signPhotos(covers, 3600);
          covers.forEach((p, i) => { map[p] = urls[i]; });
        }
        const all = works.map((w) => ({
          work_id: w.work_id,
          title: w.title || '',
          en: w.en || '',
          category: w.category || '其他',
          location: w.location || '',
          shoot_date: w.shoot_date || '',
          desc: w.desc || '',
          cover_url: map[w.cover] || '',
          count: (w.photos || []).length
        }));

        const cats = ['全部'];
        all.forEach((w) => {
          if (w.category && cats.indexOf(w.category) < 0) cats.push(w.category);
        });

        // 两张入口卡片缩略图（后台可配，缺省回退默认）
        const entryRefs = [profile && profile.entryPricingImg, profile && profile.entryWorksImg].filter(Boolean);
        const entryMap = {};
        if (entryRefs.length) {
          const signed = await data.signPhotos(entryRefs, 3600 * 24 * 365);
          entryRefs.forEach((r, i) => { entryMap[r] = signed[i] || r; });
        }
        const entryPricingImg = entryMap[(profile && profile.entryPricingImg)] || '';
        const entryWorksImg = entryMap[(profile && profile.entryWorksImg)] || '';
        // 完整作品集入口轮播：与首页轮播共用同一组图；无配置时回退旧单图，再回退默认图
        const heroSlides = (profile && Array.isArray(profile.heroSlides)) ? profile.heroSlides : [];
        const worksSlides = heroSlides.length ? heroSlides.slice() : (entryWorksImg ? [entryWorksImg] : []);

        this.setData({ all, cats, showCats: cats.length > 2, entryPricingImg, entryWorksImg, worksSlides, loading: false }, () => this.apply());
      } catch (e) {
        console.error('[gallery] 加载失败', e);
        this.setData({ loading: false });
      }
    },

    apply() {
      const { all, activeCat } = this.data;
      const list = activeCat === '全部' ? all : all.filter((w) => w.category === activeCat);
      this.setData({ list });
    },

    onCat(e) {
      const cat = e.currentTarget.dataset.cat;
      if (cat === this.data.activeCat) return;
      this.setData({ activeCat: cat }, () => this.apply());
    },

    goWork(e) {
      wx.navigateTo({ url: '/pages/album/album?id=' + e.currentTarget.dataset.id });
    },

    switchPane(index) {
      this.triggerEvent('switch-pane', { index });
    },

    goHome() { this.switchPane(0); },
    goContact() { this.switchPane(2); },

    goPricing() { wx.navigateTo({ url: '/pages/pricing/pricing' }); },

    openExternal() {
      wx.navigateToMiniProgram({
        appId: ZPN_APPID,
        path: ZPN_PATH,
        fail: () => {
          wx.setClipboardData({
            data: ZPN_URL,
            success: () => {
              wx.showModal({
                title: '链接已复制',
                content: '回到微信聊天框，把链接粘贴发给任意对话，点开就能查看完整作品集。',
                showCancel: false,
                confirmText: '知道了'
              });
            }
          });
        }
      });
    }
  }
});
