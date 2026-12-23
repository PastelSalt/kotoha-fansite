import { useEffect, useState } from 'react';
import { useI18n } from '../../shared/i18n.jsx';
import { api, errorText } from '../lib/api.js';
import { AdminClover, AdminIcon, StateBox, Sticker } from '../components/AdminIcon.jsx';
import { AnalyticsSection } from '../components/AnalyticsSection.jsx';

const CONTENT_TILES = [
  ['videos', 'circle-play'],
  ['news', 'newspaper'],
  ['achievements', 'trophy'],
  ['discography', 'disc-3'],
  ['gallery', 'images'],
];

export function DashboardPage({ user }) {
  const { t, lang } = useI18n();
  const [summary, setSummary] = useState(null);
  const [err, setErr] = useState('');

  const loadSummary = async () => {
    setErr('');
    try {
      setSummary(await api('admin/summary'));
    } catch (e) {
      setErr(errorText(e));
    }
  };

  useEffect(() => {
    loadSummary();
  }, []);

  if (err && !summary) {
    return (
      <StateBox
        text={err}
        kind="error"
        action={<button className="btn btn--ghost btn--sm" type="button" onClick={loadSummary}>{t('common.retry')}</button>}
      />
    );
  }

  const todayLong = new Intl.DateTimeFormat(lang === 'ja' ? 'ja-JP' : 'en-US', {
    dateStyle: 'full',
    timeZone: 'Asia/Tokyo',
  }).format(new Date());

  return (
    <div className="view__page">
      <section className="paper stitch welcome">
        <AdminClover variant="pink" className="welcome__deco" />
        <div className="welcome__text">
          <h1><Sticker>{t('dashboard.hello', { name: user.username })}</Sticker></h1>
          <p>{t('dashboard.intro')}</p>
        </div>
        <p className="welcome__date">
          <AdminIcon name="calendar-heart" />
          <span>{`${todayLong} · JST`}</span>
        </p>
      </section>

      <div className="block-head">
        <h2><Sticker small>{t('dashboard.contentTitle')}</Sticker></h2>
      </div>

      <div className="tiles">
        {summary
          ? (
            <>
              {CONTENT_TILES.map(([name, iconName]) => {
                const pub = Number(summary[`${name}_published`]) || 0;
                const draft = Number(summary[`${name}_draft`]) || 0;
                const total = pub + draft;
                return (
                  <a key={name} className="tile" href={`#/${name}`}>
                    <div className="tile__top">
                      <span className="tile__icon"><AdminIcon name={iconName} /></span>
                      <span className="tile__go"><AdminIcon name="arrow-right" /></span>
                    </div>
                    <p className="tile__label">{t(`nav.${name}`)}</p>
                    <p className="tile__value">{String(pub)}<small>{t('dashboard.published')}</small></p>
                    <div className="tile__foot">
                      {draft ? (
                        <span className="pill pill--draft">
                          {t(draft === 1 ? 'dashboard.draft1' : 'dashboard.draftsN', { n: draft })}
                        </span>
                      ) : (
                        <span className="tile__ok">{t('dashboard.allPublished')}</span>
                      )}
                    </div>
                    <div className="split" aria-hidden="true">
                      <span className="split__pub" style={{ width: `${total ? (pub / total) * 100 : 0}%` }} />
                    </div>
                  </a>
                );
              })}
              <a key="archive" className="tile" href="#/archive">
                <div className="tile__top">
                  <span className="tile__icon"><AdminIcon name="archive" /></span>
                  <span className="tile__go"><AdminIcon name="arrow-right" /></span>
                </div>
                <p className="tile__label">{t('nav.archive')}</p>
                <p className="tile__value">
                  {String(Number(summary.archived) || 0)}
                  <small>{t('dashboard.itemsLabel')}</small>
                </p>
                <div className="tile__foot">
                  <span className="tile__ok">{t('dashboard.archivedHint')}</span>
                </div>
                <div className="split" aria-hidden="true">
                  <span className="split__pub" style={{ width: summary.archived ? '100%' : '0%' }} />
                </div>
              </a>
            </>
          )
          : [0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="skeleton skeleton--tile" aria-hidden="true" />
          ))}
      </div>

      <AnalyticsSection />
    </div>
  );
}
