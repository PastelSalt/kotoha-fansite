import { createContext, useContext, useEffect, useState } from 'react';

const cache = new Map();
let currentLangValue = document.documentElement.lang === 'ja' ? 'ja' : 'en';
let currentDict = null;
const listeners = new Set();

export const currentLang = () => currentLangValue;
export const isLangChosen = () => document.documentElement.dataset.langChosen === '1';

function loadLocale(l, base) {
  const cacheKey = `${base}:${l}`;
  if (!cache.has(cacheKey)) {
    cache.set(
      cacheKey,
      fetch(`${base}/${l}.json`).then((r) => {
        if (!r.ok) throw new Error(`locale ${l}: HTTP ${r.status}`);
        return r.json();
      }),
    );
  }
  return cache.get(cacheKey);
}

export function t(key, vars) {
  const value = key.split('.').reduce((o, k) => (o == null ? undefined : o[k]), currentDict);
  if (value === undefined) return key;
  if (typeof value !== 'string' || !vars) return value;
  return value.replace(/\{(\w+)\}/g, (m, k) => (vars[k] === undefined ? m : String(vars[k])));
}

export async function setLang(next, { persist = false, base = '/locales' } = {}) {
  const l = next === 'ja' ? 'ja' : 'en';
  const loaded = await loadLocale(l, base);
  currentDict = loaded;
  currentLangValue = l;
  document.documentElement.lang = l;
  if (persist) {
    document.documentElement.dataset.langChosen = '1';
    try { localStorage.setItem('kf_lang', l); } catch { /* storage unavailable */ }
  }
  listeners.forEach((fn) => fn({ lang: l, dict: loaded }));
  return loaded;
}

export function onLangChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

const I18nContext = createContext({
  lang: currentLangValue,
  dict: null,
  ready: false,
  t,
  setLang: (l, opts) => setLang(l, opts),
  isLangChosen,
});

export function I18nProvider({ base = '/locales', onPick, children }) {
  const [state, setState] = useState({ lang: currentLangValue, dict: currentDict });

  useEffect(() => {
    const unsub = onLangChange(({ lang, dict }) => setState({ lang, dict }));
    if (!currentDict) {
      setLang(currentLangValue, { base }).catch((err) => console.warn(err));
    }
    return unsub;
  }, [base]);

  const changeLang = async (next, opts = {}) => {
    if (onPick) return onPick(next, opts);
    return setLang(next, { persist: true, base, ...opts });
  };

  return (
    <I18nContext.Provider
      value={{
        lang: state.lang,
        dict: state.dict,
        ready: Boolean(state.dict),
        t,
        setLang: changeLang,
        isLangChosen,
      }}
    >
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}

export function LangPill({ onPick }) {
  const { lang, t: translate, setLang: pickFromContext } = useI18n();
  const label = translate('a11y.language');
  const handlePick = (next) => {
    if (onPick) onPick(next);
    else pickFromContext(next, { persist: true });
  };
  return (
    <div
      className="lang-pill"
      data-lang-switch=""
      data-active={lang}
      role="group"
      aria-label={label === 'a11y.language' ? 'Language' : label}
    >
      {['ja', 'en'].map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-label={l === 'ja' ? '日本語' : 'English'}
          aria-pressed={lang === l}
          onClick={() => handlePick(l)}
        >
          {l === 'ja' ? 'JP' : 'EN'}
        </button>
      ))}
    </div>
  );
}

export function AdminLangSwitch({ onPick }) {
  const { lang, t: translate, setLang: pickFromContext } = useI18n();
  const label = translate('a11y.language');
  const handlePick = (next) => {
    if (onPick) onPick(next);
    else pickFromContext(next, { persist: true, base: '/locales/admin' });
  };
  return (
    <div
      className="lang-switch"
      data-lang-switch=""
      role="group"
      aria-label={label === 'a11y.language' ? 'Language' : label}
    >
      {['ja', 'en'].map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-label={l === 'ja' ? '日本語' : 'English'}
          aria-pressed={lang === l}
          onClick={() => handlePick(l)}
        >
          {l === 'ja' ? 'JP' : 'EN'}
        </button>
      ))}
    </div>
  );
}
