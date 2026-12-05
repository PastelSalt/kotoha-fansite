import { currentLang, t } from '../../shared/i18n.jsx';

export class ApiError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

let onSlow = null;
let onUnauthenticated = null;
export const setSlowHandler = (fn) => { onSlow = fn; };
export const setUnauthenticatedHandler = (fn) => { onUnauthenticated = fn; };

export async function api(path, { method = 'GET', body } = {}) {
  const opts = { method, credentials: 'same-origin', headers: { Accept: 'application/json' } };
  if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  const slowTimer = setTimeout(() => onSlow?.(true), 2500);
  let res;
  try {
    res = await fetch(`/api/${path}`, opts);
  } catch {
    throw new ApiError(0, 'NETWORK', t('common.networkError'));
  } finally {
    clearTimeout(slowTimer);
    onSlow?.(false);
  }
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) {
    const e = data?.error || {};
    const err = new ApiError(res.status, e.code || 'ERROR', e.message || t('common.error'), e.fields);
    if (err.code === 'UNAUTHENTICATED' && onUnauthenticated) onUnauthenticated();
    throw err;
  }
  return data;
}

export function errorText(err) {
  if (!err) return t('common.error');
  const key = `errors.${err.code}`;
  const translated = t(key);
  return translated !== key ? translated : (err.message || t('common.error'));
}

export function fieldErrorText(codes, keyPrefix = 'errors') {
  return [].concat(codes).map((c) => {
    const k = `${keyPrefix}.${c}`;
    const v = t(k);
    if (v !== k) return v;
    const e = t(`errors.${c}`);
    return e !== `errors.${c}` ? e : c;
  }).join(' ');
}

export function formatDateTime(iso) {
  if (!iso) return '';
  return `${new Intl.DateTimeFormat(currentLang() === 'ja' ? 'ja-JP' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Tokyo',
  }).format(new Date(iso))} JST`;
}

export const formatDate = (d) => (d ? d.slice(0, 10).replaceAll('-', '.') : '');
export const todayJst = () => new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
export const ytThumb = (id) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;

let stylesLoaded = false;
export function loadAdminStyles() {
  if (stylesLoaded) return;
  stylesLoaded = true;
  const add = (href, integrity) => {
    if (document.querySelector(`link[href="${href}"]`)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    if (integrity) {
      link.integrity = integrity;
      link.crossOrigin = 'anonymous';
    }
    document.head.append(link);
  };
  add('https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=M+PLUS+Rounded+1c:wght@500;700;800&display=swap');
  add('https://cdnjs.cloudflare.com/ajax/libs/animate.css/4.1.1/animate.min.css', 'sha384-Gu3KVV2H9d+yA4QDpVB7VcOyhJlAVrcXd0thEjr4KznfaFPLe0xQJyonVxONa4ZC');
}
