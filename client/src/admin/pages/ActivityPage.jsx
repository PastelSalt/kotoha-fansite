import { useCallback, useEffect, useState } from 'react';
import { useI18n } from '../../shared/i18n.jsx';
import { useAdminUi } from '../context/AdminUiContext.jsx';
import { api, errorText, formatDateTime } from '../lib/api.js';
import { AdminIcon, PageHead, StateBox } from '../components/AdminIcon.jsx';

const ACTION_ICONS = {
  create: 'plus',
  update: 'pencil',
  publish: 'eye',
  unpublish: 'eye-off',
  archive: 'archive',
  restore: 'archive-restore',
  upload: 'upload',
  delete: 'trash-2',
  login: 'log-in',
  logout: 'log-out',
};

const actionIcon = (code) => ACTION_ICONS[String(code).split('.').pop().split('_')[0]] || 'history';

export function ActivityPage() {
  const { t } = useI18n();
  const { toast } = useAdminUi();
  const [items, setItems] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [status, setStatus] = useState('loading');
  const [errMsg, setErrMsg] = useState('');

  const load = useCallback(async (append = false, nextCursor = null) => {
    if (!append) setStatus('loading');
    try {
      const qs = new URLSearchParams({ limit: '50' });
      if (append && nextCursor) qs.set('cursor', nextCursor);
      const page = await api(`admin/activity?${qs}`);
      setItems((prev) => (append ? [...prev, ...page.items] : page.items));
      setCursor(page.nextCursor);
      setStatus('ready');
    } catch (err) {
      if (append) toast(errorText(err), 'error');
      else {
        setErrMsg(errorText(err));
        setStatus('error');
      }
    }
  }, [toast]);

  useEffect(() => {
    load(false);
  }, [load]);

  const actionLabel = (code) => {
    const label = t(`activity.actions.${code}`);
    return typeof label === 'string' && label !== `activity.actions.${code}` ? label : code;
  };

  return (
    <div className="view__page">
      <PageHead titleKey="activity.title" hintKey="activity.hint" />

      <div className="items">
        {status === 'loading' && [0, 1, 2].map((i) => (
          <div key={i} className="skeleton" style={{ height: '76px' }} aria-hidden="true" />
        ))}
        {status === 'error' && (
          <StateBox
            text={errMsg}
            kind="error"
            action={<button className="btn btn--ghost btn--sm" type="button" onClick={() => load(false)}>{t('common.retry')}</button>}
          />
        )}
        {status === 'ready' && !items.length && <StateBox text={t('common.empty')} />}
        {status === 'ready' && items.map((a) => {
          const detail = a.details?.label || a.details?.username || a.details?.author;
          return (
            <article key={a.id} className="item item--plain">
              <span className="item__icon"><AdminIcon name={actionIcon(a.action)} /></span>
              <div className="item__main">
                <p className="item__title">{actionLabel(a.action)}</p>
                <p className="item__meta">
                  <span className="pill pill--admin">{a.username}</span>
                  <span>{formatDateTime(a.createdAt)}</span>
                </p>
                {detail && <p className="item__text">{detail}</p>}
              </div>
            </article>
          );
        })}
      </div>

      <div className="more">
        {cursor && (
          <button className="btn btn--ghost" type="button" onClick={() => load(true, cursor)}>
            {t('common.loadMore')}
          </button>
        )}
      </div>
    </div>
  );
}
