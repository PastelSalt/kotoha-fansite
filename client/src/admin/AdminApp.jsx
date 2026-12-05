import { useCallback, useEffect, useRef, useState } from 'react';
import {
  I18nProvider, AdminLangSwitch, currentLang, isLangChosen, setLang, useI18n,
} from '../shared/i18n.jsx';
import { AdminUiProvider, useAdminUi } from './context/AdminUiContext.jsx';
import { AdminClover, AdminIcon, Sticker } from './components/AdminIcon.jsx';
import { PasswordForm } from './components/PasswordForm.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { ContentPage } from './pages/ContentPage.jsx';
import { GalleryPage } from './pages/GalleryPage.jsx';
import { ArchivePage } from './pages/ArchivePage.jsx';
import { ActivityPage } from './pages/ActivityPage.jsx';
import { AccountsPage } from './pages/AccountsPage.jsx';
import { AccountPage } from './pages/AccountPage.jsx';
import { api, errorText, loadAdminStyles, setSlowHandler, setUnauthenticatedHandler } from './lib/api.js';

const LOCALES = '/locales/admin';
const VALID_ROUTES = new Set([
  'dashboard', 'videos', 'news', 'achievements', 'discography',
  'gallery', 'archive', 'activity', 'accounts', 'account',
]);

function parseRoute() {
  const name = location.hash.replace(/^#\/?/, '').split('/')[0];
  return VALID_ROUTES.has(name) ? name : 'dashboard';
}

function AdminShell() {
  const { t } = useI18n();
  const { toast } = useAdminUi();
  const [user, setUser] = useState(null);
  const [route, setRoute] = useState(parseRoute);
  const [navOpen, setNavOpen] = useState(false);

  const wakingRef = useRef(false);
  const viewRef = useRef(null);
  const navToggleRef = useRef(null);

  const closeNav = useCallback(({ restoreFocus = false } = {}) => {
    setNavOpen(false);
    if (restoreFocus) navToggleRef.current?.focus();
  }, []);

  useEffect(() => {
    loadAdminStyles();
    setUnauthenticatedHandler(() => location.replace('/login'));
    setSlowHandler((slow) => {
      if (slow && !wakingRef.current) {
        wakingRef.current = true;
        toast(t('common.wakingUp'), 'info', 9000);
      }
      if (!slow) wakingRef.current = false;
    });

    const boot = async () => {
      let me;
      try {
        ({ user: me } = await api('auth/me'));
      } catch {
        location.replace('/login');
        return;
      }

      let lang = currentLang();
      if (!isLangChosen()) {
        if (me?.preferredLang) lang = me.preferredLang;
        else {
          try {
            const geo = await (await fetch('/api/public/geo')).json();
            lang = geo.lang || lang;
          } catch { /* default */ }
        }
      }
      await setLang(lang, { base: LOCALES });
      setUser(me);
    };

    boot().catch((err) => {
      console.error(err);
      toast(errorText(err), 'error');
    });

    const onHashChange = () => {
      setRoute(parseRoute());
      setNavOpen(false);
      viewRef.current?.focus({ preventScroll: true });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => {
      setSlowHandler(null);
      setUnauthenticatedHandler(null);
      window.removeEventListener('hashchange', onHashChange);
    };
  }, [toast]); // boot runs once; t read inside slow handler

  useEffect(() => {
    if (!user) {
      document.body.dataset.state = 'booting';
    } else if (user.mustChangePassword) {
      document.body.dataset.state = 'forced';
    } else {
      document.body.dataset.state = 'ready';
    }
  }, [user]);

  useEffect(() => {
    if (!navOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') closeNav({ restoreFocus: true });
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [navOpen, closeNav]);

  const handlePickLanguage = async (lang) => {
    await setLang(lang, { persist: true, base: LOCALES });
    api('auth/preferences', { method: 'POST', body: { preferredLang: lang } }).catch(() => {});
  };

  const handleSignOut = async () => {
    try { await api('auth/logout', { method: 'POST' }); } catch { /* signed out */ }
    location.replace('/login');
  };

  const renderRouteView = () => {
    if (!user) {
      return <p className="view__loading">{t('common.loading')}</p>;
    }
    if (user.mustChangePassword) {
      return (
        <div className="paper forced">
          <h1><Sticker small>{t('password.forcedTitle')}</Sticker></h1>
          <p className="form-hint forced__intro">{t('password.forcedIntro')}</p>
          <PasswordForm forced username={user.username} onDone={(fresh) => setUser(fresh)} />
        </div>
      );
    }
    switch (route) {
      case 'videos':
      case 'news':
      case 'achievements':
      case 'discography':
        return <ContentPage key={route} name={route} />;
      case 'gallery':
        return <GalleryPage />;
      case 'archive':
        return <ArchivePage />;
      case 'activity':
        return <ActivityPage />;
      case 'accounts':
        return user.role === 'owner' ? <AccountsPage /> : <DashboardPage user={user} />;
      case 'account':
        return <AccountPage user={user} onPasswordChanged={(fresh) => setUser(fresh)} />;
      default:
        return <DashboardPage user={user} />;
    }
  };

  const navLink = (name, iconName, labelKey) => (
    <a
      href={`#/${name}`}
      data-route={name}
      aria-current={route === name ? 'page' : undefined}
      onClick={() => setNavOpen(false)}
    >
      <AdminIcon name={iconName} />
      <span>{t(labelKey)}</span>
    </a>
  );

  return (
    <>
      <a className="skip-link" href="#view">{t('a11y.skip')}</a>

      <header className="topbar">
        <button
          ref={navToggleRef}
          className="topbar__menu icon-btn"
          type="button"
          id="nav-toggle"
          aria-controls="sidebar"
          aria-expanded={navOpen}
          onClick={() => (navOpen ? closeNav({ restoreFocus: true }) : setNavOpen(true))}
        >
          <AdminIcon name="menu" />
          <span className="visually-hidden">{t('a11y.menu')}</span>
        </button>
        <a className="topbar__brand" href="#/dashboard">
          <img src="/assets/img/logo-500.webp" alt="Kotoha" width={500} height={144} />
          <span>Admin</span>
        </a>
        <div className="topbar__right">
          <AdminLangSwitch onPick={handlePickLanguage} />
          <span className="user-badge" id="user-badge">
            {user && (
              <>
                <span className="user-badge__avatar" aria-hidden="true">
                  <AdminClover variant={user.role === 'owner' ? '' : 'pink'} />
                </span>
                <span>{user.username}</span>
                <span className={`pill pill--${user.role}`}>{t(`roles.${user.role}`)}</span>
              </>
            )}
          </span>
          <a className="btn btn--ghost btn--sm" href="/" target="_blank" rel="noopener">
            <AdminIcon name="external-link" /> <span>{t('common.backToSite')}</span>
          </a>
          <button className="btn btn--ghost btn--sm" type="button" id="sign-out" onClick={handleSignOut}>
            <AdminIcon name="log-out" /> <span>{t('common.signOut')}</span>
          </button>
        </div>
      </header>

      <nav className={`sidebar${navOpen ? ' is-open' : ''}`} id="sidebar" aria-label={t('a11y.adminNav')}>
        <div className="sidebar__group">
          <ul>
            <li>{navLink('dashboard', 'layout-dashboard', 'nav.dashboard')}</li>
          </ul>
        </div>
        <div className="sidebar__group">
          <p className="sidebar__label"><AdminClover /><span>{t('nav.groups.content')}</span></p>
          <ul>
            <li>{navLink('videos', 'circle-play', 'nav.videos')}</li>
            <li>{navLink('news', 'newspaper', 'nav.news')}</li>
            <li>{navLink('achievements', 'trophy', 'nav.achievements')}</li>
            <li>{navLink('discography', 'disc-3', 'nav.discography')}</li>
            <li>{navLink('gallery', 'images', 'nav.gallery')}</li>
          </ul>
        </div>
        <div className="sidebar__group">
          <p className="sidebar__label"><AdminClover variant="pink" /><span>{t('nav.groups.records')}</span></p>
          <ul>
            <li>{navLink('archive', 'archive', 'nav.archive')}</li>
            <li>{navLink('activity', 'history', 'nav.activity')}</li>
          </ul>
        </div>
        <div className="sidebar__group">
          <p className="sidebar__label"><AdminClover /><span>{t('nav.groups.account')}</span></p>
          <ul>
            <li hidden={user?.role !== 'owner'}>
              {navLink('accounts', 'users', 'nav.accounts')}
            </li>
            <li>{navLink('account', 'user-round-cog', 'nav.account')}</li>
          </ul>
        </div>
      </nav>
      <div
        className={`nav-scrim${navOpen ? ' is-open' : ''}`}
        id="nav-scrim"
        aria-hidden="true"
        onClick={() => closeNav({ restoreFocus: true })}
      />

      <main className="view" id="view" tabIndex={-1} ref={viewRef}>
        {renderRouteView()}
      </main>
    </>
  );
}

export function AdminApp() {
  return (
    <I18nProvider base={LOCALES}>
      <AdminUiProvider>
        <AdminShell />
      </AdminUiProvider>
    </I18nProvider>
  );
}
