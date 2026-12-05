import { useCallback, useEffect, useState } from 'react';
import { useI18n } from '../../shared/i18n.jsx';
import { useAdminUi } from '../context/AdminUiContext.jsx';
import { api, errorText, formatDateTime } from '../lib/api.js';
import { AdminIcon, PageHead, StateBox } from '../components/AdminIcon.jsx';

const SECTIONS = ['videos', 'news', 'achievements', 'discography_items', 'gallery_images', 'admin_users'];
const SECTION_ICONS = {
  videos: 'circle-play',
  news: 'newspaper',
  achievements: 'trophy',
  discography_items: 'disc-3',
  gallery_images: 'images',
  admin_users: 'user-round',
};

export function ArchivePage() {
  const { t } = useI18n();
  const { toast } = useAdminUi();
  const [source, setSource] = useState('');
  const [items, setItems] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [status, setStatus] = useState('loading');
  const [errMsg, setErrMsg] = useState('');

  const load = useCallback(async (append = false, nextCursor = null) => {
    if (!append) setStatus('loading');
    try {
      const qs = new URLSearchParams({ limit: '30' });
      if (source) qs.set('source', source);
      if (append && nextCursor) qs.set('cursor', nextCursor);
      const page = await api(`admin/archive?${qs}`);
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
  }, [source, toast]);

  useEffect(() => {
    setItems([]);
    setCursor(null);
    load(false);
  }, [source, load]);

  const restore = async (a) => {
    try {
      await api(`admin/archive/${a.id}/restore`, { method: 'POST' });
      toast(t('archive.restoreDone'));
      load(false);
    } catch (err) {
      toast(errorText(err), 'error');
    }
  };

  return (
    <div className="view__page">
      <PageHead titleKey="archive.title" hintKey="archive.hint" />

      <div className="toolbar">
        <select
          aria-label={t('archive.from')}
          value={source}
          onChange={(e) => setSource(e.target.value)}
        >
          <option value="">{t('common.all')}</option>
          {SECTIONS.map((s) => (
            <option key={s} value={s}>{t(`archive.sections.${s}`)}</option>
          ))}
        </select>
      </div>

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
        {status === 'ready' && items.map((a) => (
          <article key={a.id} className={a.restorable ? 'item' : 'item item--plain'}>
            <span className="item__icon item__icon--pink">
              <AdminIcon name={SECTION_ICONS[a.sourceTable] || 'archive'} />
            </span>
            <div className="item__main">
              <p className="item__title">{a.label || `#${a.originalId}`}</p>
              <p className="item__meta">
                <span className="pill pill--section">{t(`archive.sections.${a.sourceTable}`)}</span>
                <span>{`${t('archive.when')}: ${formatDateTime(a.archivedAt)}`}</span>
                <span>{`${t('archive.by')}: ${a.archivedBy}`}</span>
                {a.restoredAt && <span className="pill pill--published">{t('archive.restored')}</span>}
              </p>
              {a.reason && <p className="item__text">{`${t('archive.reason')}: ${a.reason}`}</p>}
              {a.note && <p className="item__text">{a.note}</p>}
            </div>
            {a.restorable && (
              <div className="item__actions">
                <button className="btn btn--ghost btn--sm" type="button" onClick={() => restore(a)}>
                  <AdminIcon name="archive-restore" /> {t('common.restore')}
                </button>
              </div>
            )}
          </article>
        ))}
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
