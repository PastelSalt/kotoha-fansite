import { useI18n } from '../../shared/i18n.jsx';
import { nextStream } from '../lib/countdown.js';
import { cloudinaryUrl, daysUntil, formatDate } from '../lib/format.js';
import { CloverSprite } from './CloverSprite.jsx';

export function PulseStrip({ upcoming, fanArtPick, galleryStatus }) {
  const { t } = useI18n();
  const jstNow = new Date(Date.now() + 9 * 3600e3);
  const dow = (jstNow.getUTCDay() + 6) % 7;
  const monday = Date.UTC(jstNow.getUTCFullYear(), jstNow.getUTCMonth(), jstNow.getUTCDate() - dow);
  const dayNames = t('home.days');
  const daysList = Array.isArray(dayNames) ? dayNames : ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
  const live = nextStream()?.live;
  const upcomingDays = upcoming ? daysUntil(upcoming.releasedOn) : 0;

  return (
    <section
      className="scene scene--pulse"
      id="pulse"
      data-section="pulse"
      data-art="home"
      data-accent="pulse"
      aria-label={t('home.weekLabel')}
    >
      <div className="scene__inner">
        <div className="pulse-grid">
          <article className="paper surface--quiet pulse-card reveal">
            <header className="mini-title">
              <CloverSprite symbol="cl-leaf" className="cl" />
              <span className="mini-title__en">{t('home.nextStream')}</span>
              <span className="mini-title__ja" lang="ja">今週の予定</span>
            </header>
            <ol className="week" id="week" aria-label={t('home.weekLabel')}>
              {daysList.map((name, i) => {
                const d = new Date(monday + i * 864e5);
                const stream = i === 1 || i === 4;
                const today = i === dow;
                return (
                  <li key={i} className={`week__day${stream ? ' is-stream' : ''}${today ? ' is-today' : ''}`}>
                    <span>{name}</span>
                    <span className="week__date">{String(d.getUTCDate())}</span>
                    <span className="week__tag">
                      {stream ? (today && live ? t('home.live').replace(/[!！]$/, '') : '21:00') : ''}
                    </span>
                    {stream && <CloverSprite symbol="cl-leaf" className="cl" />}
                  </li>
                );
              })}
            </ol>
          </article>

          {upcoming && (
            <article className="paper soon soon--mini stitch pulse-card reveal" id="home-soon">
              <span className="tape tape--right" />
              <span className="sticker sticker--sm sticker--pink soon__label">{t('discography.comingSoon')}</span>
              <p className="soon__title">{upcoming.title}</p>
              <p className="soon__count">
                {t('discography.inDays', { n: upcomingDays })} · {formatDate(upcoming.releasedOn)}
              </p>
            </article>
          )}

          {galleryStatus === 'loading' ? (
            <div className="skeleton skeleton--note pulse-card" aria-hidden="true" />
          ) : (
            fanArtPick && (
              <article className="paper paper--grid fanart pulse-card reveal" id="home-fanart">
                <img
                  src={cloudinaryUrl(fanArtPick.url, 240)}
                  alt={t('gallery.alt', { name: fanArtPick.authorName })}
                  width={96}
                  height={96}
                  loading="lazy"
                />
                <div>
                  <p className="mini-title">
                    <CloverSprite symbol="cl-leaf" className="cl cl--gold" />
                    <span className="mini-title__en">{t('home.fanArtTitle')}</span>
                  </p>
                  <p className="ink-soft">{t('home.fanArtBy', { name: fanArtPick.authorName })}</p>
                  <a className="chip" href="#gallery" data-nav-link="gallery">{t('home.seeGallery')}</a>
                </div>
              </article>
            )
          )}
        </div>
      </div>
    </section>
  );
}
