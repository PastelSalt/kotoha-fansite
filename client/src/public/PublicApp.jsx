import { useCallback, useEffect, useRef, useState } from 'react';
import { I18nProvider, currentLang, isLangChosen, onLangChange, setLang, t } from '../shared/i18n.jsx';
import { getJson } from './lib/api.js';
import { upcomingRelease } from './lib/format.js';
import { celebrateSpecialDays, goldenCloverReward, homeIntro, popTitlesOnArrival } from './lib/fx.js';
import { forceHideLoader, hideLoader, showLoaderArt, showLoaderText, waitForAssets } from './lib/loader.js';
import { startBackdrop } from './lib/backdrop.js';
import { initScroll, scrollToEl } from './lib/scroll.js';
import { startScrollLife } from './lib/scrollLife.js';
import { startSparkles } from './lib/sparkles.js';
import { flush, initTracking, setSection, startDwell, track } from './lib/track.js';
import { usePagedList } from './lib/usePagedList.js';
import { AboutSection } from './components/AboutSection.jsx';
import { Backdrop } from './components/Backdrop.jsx';
import { IconSprite } from './components/CloverSprite.jsx';
import { DiscographySection } from './components/DiscographySection.jsx';
import { Footer } from './components/Footer.jsx';
import { GallerySection } from './components/GallerySection.jsx';
import { HomeSection } from './components/HomeSection.jsx';
import { MobileDock } from './components/MobileDock.jsx';
import { MobileMenu } from './components/MobileMenu.jsx';
import { NewsSection } from './components/NewsSection.jsx';
import { PulseStrip } from './components/PulseStrip.jsx';
import { SiteNav } from './components/SiteNav.jsx';

function decodeImage(img) {
  if (!img) return Promise.resolve();
  img.loading = 'eager';
  if (img.complete && img.naturalWidth) return img.decode().catch(() => {});
  return new Promise((resolve) => {
    img.addEventListener('load', resolve, { once: true });
    img.addEventListener('error', resolve, { once: true });
  }).then(() => img.decode().catch(() => {}));
}

function PublicContent() {
  const [homeData, setHomeData] = useState(null);
  const [homeStatus, setHomeStatus] = useState('loading');
  const [galleryItems, setGalleryItems] = useState([]);
  const [galleryStatus, setGalleryStatus] = useState('loading');
  const [galleryDone, setGalleryDone] = useState(false);
  const [fanArtPick, setFanArtPick] = useState(null);
  const [activeSection, setActiveSection] = useState('home');
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuOrigin, setMenuOrigin] = useState(null);
  const [motionStarted, setMotionStarted] = useState(false);
  const [foundClovers, setFoundClovers] = useState([]);

  const backdropRef = useRef(null);
  const lastMenuTriggerRef = useRef(null);
  const loaderDoneRef = useRef(false);
  const galleryRef = useRef({ items: [], cursor: null, done: false, busy: false });

  const newsList = usePagedList({ endpoint: '/api/public/news', limit: 20, axis: 'page' });
  const videosList = usePagedList({ endpoint: '/api/public/videos', limit: 20, axis: 'page' });
  const discoList = usePagedList({ endpoint: '/api/public/discography', limit: 20, axis: 'page' });
  const achievementsList = usePagedList({ endpoint: '/api/public/achievements', limit: 30, axis: 'page' });

  const discoverClover = useCallback((key) => {
    setFoundClovers((prev) => {
      if (prev.includes(key)) return prev;
      const next = [...prev, key];
      if (next.length === 3) goldenCloverReward();
      return next;
    });
  }, []);

  const loadHome = useCallback(async () => {
    setHomeStatus('loading');
    try {
      const data = await getJson('/api/public/home');
      setHomeData(data);
      setHomeStatus('ready');
    } catch (err) {
      console.warn(err);
      setHomeData({ video: null, news: [] });
      setHomeStatus('error');
    }
  }, []);

  const loadGalleryPage = useCallback(async () => {
    const st = galleryRef.current;
    if (st.busy || st.done) return;
    st.busy = true;
    try {
      const url = `/api/public/gallery?limit=18${st.cursor ? `&cursor=${encodeURIComponent(st.cursor)}` : ''}`;
      const page = await getJson(url);
      const nextItems = [...st.items, ...page.items];
      const nextDone = !page.nextCursor;
      st.items = nextItems;
      st.cursor = page.nextCursor;
      st.done = nextDone;
      setGalleryItems(nextItems);
      setGalleryDone(nextDone);
      setGalleryStatus('ready');
      setFanArtPick((prev) => {
        if (!nextItems.length) return null;
        if (prev && nextItems.some((x) => x.id === prev.id)) return prev;
        return nextItems[Math.floor(Math.random() * nextItems.length)];
      });
    } catch (err) {
      console.warn(err);
      if (!st.items.length) setGalleryStatus('error');
    } finally {
      st.busy = false;
    }
  }, []);

  const retryGallery = useCallback(() => {
    galleryRef.current = { items: [], cursor: null, done: false, busy: false };
    setGalleryStatus('loading');
    loadGalleryPage();
  }, [loadGalleryPage]);

  const handlePickLanguage = useCallback(async (next) => {
    if (next !== currentLang()) track('language_switch', { l: next });
    await setLang(next, { persist: true, base: '/locales' });
    const url = new URL(location.href);
    url.searchParams.set('lang', next);
    history.replaceState(null, '', url);
  }, []);

  const openMenu = useCallback((trigger) => {
    lastMenuTriggerRef.current = trigger;
    const r = trigger.getBoundingClientRect();
    setMenuOrigin({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
    setMenuOpen(true);
  }, []);

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    lastMenuTriggerRef.current?.focus();
  }, []);

  useEffect(() => {
    let cancelled = false;
    const cleanups = [];

    cleanups.push(initTracking());
    showLoaderArt();

    cleanups.push(onLangChange(() => {
      const title = t('meta.title');
      if (title !== 'meta.title') document.title = title;
      if (!loaderDoneRef.current) showLoaderText();
    }));

    const resolveInitialLanguage = async () => {
      let lang = currentLang();
      if (!isLangChosen()) {
        try {
          const geo = await getJson('/api/public/geo', { timeout: 2500 });
          if (geo.lang === 'ja' || geo.lang === 'en') lang = geo.lang;
        } catch { /* default EN */ }
      }
      await setLang(lang, { base: '/locales' });
    };

    const boot = async () => {
      const homePromise = loadHome();
      const timing = await waitForAssets({
        tier1: [
          () => resolveInitialLanguage().then(() => { track('page_view'); flush(); }),
          () => document.fonts?.ready,
          () => decodeImage(document.querySelector('img[data-bg="home"]')),
          () => Promise.race([homePromise, new Promise((r) => setTimeout(r, 4000))]),
        ],
        tier2: [
          ...['about', 'news', 'discography', 'gallery'].map((n) => () => decodeImage(document.querySelector(`img[data-bg="${n}"]`))),
          () => decodeImage(document.querySelector('.clover-stage__pose img')),
          () => decodeImage(document.querySelector('.profile__avatar')),
          () => newsList.load(),
          () => videosList.load(),
          () => discoList.load(),
          () => achievementsList.load(),
          () => loadGalleryPage(),
        ],
      });
      if (cancelled) return;

      document.documentElement.dataset.loadMs = String(timing);
      track('loader_timing', { ms: timing });

      startScrollLife();
      setMotionStarted(true);
      cleanups.push(startSparkles());
      cleanups.push(startBackdrop(backdropRef.current, [...document.querySelectorAll('.scene[data-art]')]));
      cleanups.push(initScroll());

      const sectionIo = new IntersectionObserver((entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            const name = e.target.dataset.section;
            setActiveSection(name);
            setSection(name);
          }
        }
      }, { rootMargin: '-50% 0px -50% 0px' });
      document.querySelectorAll('[data-section]').forEach((s) => sectionIo.observe(s));
      cleanups.push(() => sectionIo.disconnect());

      const target = location.hash && document.getElementById(location.hash.slice(1));
      if (target) scrollToEl(target, { immediate: true });

      await hideLoader();
      loaderDoneRef.current = true;
      if (cancelled) return;

      const farIo = new IntersectionObserver((entries) => {
        for (const e of entries) e.target.classList.toggle('is-far', !e.isIntersecting);
      }, { rootMargin: '100% 0px' });
      document.querySelectorAll('.scene').forEach((s) => farIo.observe(s));
      cleanups.push(() => farIo.disconnect());

      startDwell();
      homeIntro();
      celebrateSpecialDays();
      document.fonts?.ready.then(() => {
        if (!cancelled) cleanups.push(popTitlesOnArrival());
      });
    };

    boot().catch((err) => {
      console.error(err);
      forceHideLoader();
    });

    return () => {
      cancelled = true;
      cleanups.forEach((fn) => fn?.());
    };
  }, []); // mount-once boot orchestrator

  const upcoming = upcomingRelease(discoList.items);

  return (
    <>
      <IconSprite />
      <a className="skip-link" href="#main">{t('a11y.skip')}</a>

      <Backdrop backdropRef={backdropRef} />

      <SiteNav
        activeSection={activeSection}
        menuOpen={menuOpen}
        onOpenMenu={openMenu}
        onPickLanguage={handlePickLanguage}
        onDiscoverClover={discoverClover}
      />

      <MobileMenu
        open={menuOpen}
        origin={menuOrigin}
        activeSection={activeSection}
        onClose={closeMenu}
        onPickLanguage={handlePickLanguage}
      />

      <main id="main">
        <h1 className="visually-hidden">{t('meta.title')}</h1>

        <HomeSection
          homeData={homeData}
          homeStatus={homeStatus}
          onRetryHome={loadHome}
          motionStarted={motionStarted}
        />

        <PulseStrip
          upcoming={upcoming}
          fanArtPick={fanArtPick}
          galleryStatus={galleryStatus}
        />

        <AboutSection onDiscoverClover={discoverClover} />

        <NewsSection newsList={newsList} videosList={videosList} />

        <DiscographySection
          discoList={discoList}
          achievementsList={achievementsList}
          upcoming={upcoming}
        />

        <GallerySection
          items={galleryItems}
          status={galleryStatus}
          done={galleryDone}
          onLoadMore={loadGalleryPage}
          onRetry={retryGallery}
        />
      </main>

      <Footer
        galleryItems={galleryItems}
        onPickLanguage={handlePickLanguage}
        cloversFound={foundClovers.length}
      />

      <MobileDock activeSection={activeSection} hidden={menuOpen} />
    </>
  );
}

export function PublicApp() {
  return (
    <I18nProvider base="/locales">
      <PublicContent />
    </I18nProvider>
  );
}
