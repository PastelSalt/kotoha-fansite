import { useEffect, useRef, useState } from 'react';
import { I18nProvider, AdminLangSwitch, currentLang, isLangChosen, setLang, useI18n } from '../../shared/i18n.jsx';
import { AdminClover } from '../components/AdminIcon.jsx';
import { api, errorText, loadAdminStyles, setSlowHandler } from '../lib/api.js';

const LOCALES = '/locales/admin';

function LoginForm() {
  const { t } = useI18n();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [waking, setWaking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const usernameRef = useRef(null);
  const passwordRef = useRef(null);

  useEffect(() => {
    loadAdminStyles();
    setSlowHandler(setWaking);
    const boot = async () => {
      try {
        await api('auth/me');
        location.replace('/admin');
        return;
      } catch { /* not signed in */ }

      let lang = currentLang();
      if (!isLangChosen()) {
        try {
          const geo = await (await fetch('/api/public/geo')).json();
          lang = geo.lang || lang;
        } catch { /* default */ }
      }
      await setLang(lang, { base: LOCALES });
      usernameRef.current?.focus();
    };
    boot();
    return () => setSlowHandler(null);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const u = username.trim();
    if (!u || !password) {
      setError(t('errors.INVALID_CREDENTIALS'));
      return;
    }
    setSubmitting(true);
    try {
      await api('auth/login', { method: 'POST', body: { username: u, password } });
      location.replace('/admin');
    } catch (err) {
      setError(errorText(err));
      setPassword('');
      passwordRef.current?.focus();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-card paper animate__animated animate__fadeInUp">
      <AdminClover className="auth-card__deco auth-card__deco--a" />
      <AdminClover variant="pink" className="auth-card__deco auth-card__deco--b" />
      <img className="auth-card__logo" src="/assets/img/logo-500.webp" alt="Kotoha" width={500} height={144} />
      <h1 className="auth-card__title">
        <span className="sticker sticker--sm">{t('login.title')}</span>
      </h1>
      <form id="login-form" className="form" method="post" action="/login" noValidate onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="username">{t('login.username')}</label>
          <input
            ref={usernameRef}
            id="username"
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="password">{t('login.password')}</label>
          <input
            ref={passwordRef}
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <label className="check">
            <input
              type="checkbox"
              id="show-password"
              checked={showPassword}
              onChange={(e) => setShowPassword(e.target.checked)}
            />{' '}
            <span>{t('login.show')}</span>
          </label>
        </div>
        <p className="form-error" id="login-error" role="alert" hidden={!error}>{error}</p>
        <p className="form-hint" id="login-waking" hidden={!waking}>{t('common.wakingUp')}</p>
        <button className="btn btn--primary btn--block" type="submit" id="login-submit" disabled={submitting}>
          {submitting ? t('login.signingIn') : t('login.submit')}
        </button>
      </form>
      <div className="auth-card__foot">
        <a href="/">{t('common.backToSite')}</a>
        <AdminLangSwitch onPick={(l) => setLang(l, { persist: true, base: LOCALES })} />
      </div>
    </main>
  );
}

export function LoginPage() {
  return (
    <I18nProvider base={LOCALES}>
      <LoginForm />
    </I18nProvider>
  );
}
