// components/panes/index —— 首页内容组件（供宿主页 swiper 承载）
const data = require('../../../libs/data');
const auth = require('../../../libs/auth');

Component({
  options: { styleIsolation: 'apply-shared' },
  data: {
    profile: data.DEFAULT_PROFILE,
    works: [],
    featured: null,
    loading: true,
    eventId: '',
    isAdmin: false,
    heroImg: 'https://wenzi-photo-d5g7d8v4ld307c0af-1307328963.tcloudbaseapp.com/work_photos/share.jpg',
    slides: ['https://wenzi-photo-d5g7d8v4ld307c0af-1307328963.tcloudbaseapp.com/work_photos/share.jpg'],
    year: new Date().getFullYear()
  },

  lifetimes: {
    attached() {
      this.loadAll();
    }
  },

  methods: {
    noop() {},

    // 宿主切回本页时刷新（对应原 onShow）
    async refresh() {
      this.setData({ isAdmin: await auth.checkAdmin() });
      if (this._loadedOnce) this.loadFeatured();
    },

    async loadAll() {
      try {
        const [profile, works, packages] = await Promise.all([
          data.getProfile(),
          data.getWorks(),
          data.getPackages()
        ]);

        const top = works.slice(0, 4);
        const covers = top.map((w) => w.cover).filter(Boolean);
        let coverMap = {};
        if (covers.length) {
          const urls = await data.signPhotos(covers, 3600);
          covers.forEach((p, i) => { coverMap[p] = urls[i]; });
        }

        const list = top.map((w) => ({
          work_id: w.work_id,
          title: w.title || '',
          en: w.en || '',
          category: w.category || '',
          location: w.location || '',
          cover_url: coverMap[w.cover] || ''
        }));

        const featured = packages.filter((p) => p.popular)[0] || packages[0] || null;

        const hero = profile.hero || this.data.heroImg;
        const slideSet = [];
        if (hero) slideSet.push(hero);
        list.forEach((w) => {
          if (w.cover_url && slideSet.indexOf(w.cover_url) < 0) slideSet.push(w.cover_url);
        });

        this.setData({ profile, works: list, featured, heroImg: hero, slides: slideSet.slice(0, 5), loading: false });
        this._loadedOnce = true;
        wx.setNavigationBarTitle({ title: profile.brand || 'WZ摄影' });
      } catch (e) {
        console.error('[index] 加载失败', e);
        this.setData({ loading: false });
      }
    },

    async loadFeatured() {
      try {
        const [packages, profile] = await Promise.all([data.getPackages(true), data.getProfile(true)]);
        const featured = packages.filter((p) => p.popular)[0] || packages[0] || null;
        this.setData({ featured, profile, heroImg: profile.hero || this.data.heroImg });
        if (profile) wx.setNavigationBarTitle({ title: profile.brand || 'WZ摄影' });
      } catch (e) { /* ignore */ }
    },

    // 跨栏切换：通知宿主页切到对应 pane
    switchPane(index) {
      this.triggerEvent('switch-pane', { index });
    },

    goWorks() { this.switchPane(1); },
    goWork(e) {
      const id = e.currentTarget.dataset.id;
      wx.navigateTo({ url: '/pages/album/album?id=' + id });
    },
    goPricing() { this.switchPane(2); },
    goContact() { this.switchPane(3); },
    goAbout() { wx.navigateTo({ url: '/pages/about/about' }); },

    onInput(e) {
      this.setData({ eventId: (e.detail.value || '').trim() });
    },

    onGo() {
      const id = this.data.eventId;
      if (!id) { wx.showToast({ title: '请输入场次编号', icon: 'none' }); return; }
      wx.navigateTo({ url: '/pages/select/select?event=' + encodeURIComponent(id) });
    }
  }
});
