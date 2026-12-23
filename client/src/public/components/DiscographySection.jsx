import { Fragment, useMemo, useState } from 'react';
import { useI18n } from '../../shared/i18n.jsx';
import { daysUntil, formatDate, ytThumb } from '../lib/format.js';
import { CloverSprite, Icon } from './CloverSprite.jsx';
import { ExternalLinkChip, LinkChips } from './ExternalLinkChip.jsx';
import { StateNote } from './StateNote.jsx';

const RELEASE_FILTERS = [
  { key: 'all', labelKey: 'discography.filterAll', match: () => true },
  { key: 'single', labelKey: 'discography.filterSingle', match: (r) => r.releaseType === 'single' },
  { key: 'album', labelKey: 'discography.filterAlbum', match: (r) => r.releaseType === 'album' || r.releaseType === 'ep' },
  { key: 'tie_in', labelKey: 'discography.filterTieIn', match: (r) => r.releaseType === 'tie_in' },
  {
    key: 'other',
    labelKey: 'discography.filterOther',
    match: (r) => !['single', 'album', 'ep', 'tie_in'].includes(r.releaseType),
  },
];

export function DiscographySection({ discoList, achievementsList, upcoming }) {
  const { t } = useI18n();
  const [filter, setFilter] = useState('all');
  const [playingId, setPlayingId] = useState(null);
  const [toggledYears, setToggledYears] = useState(() => new Set());

  const visibleReleases = useMemo(
    () => discoList.items.filter((r) => r !== upcoming),
    [discoList.items, upcoming],
  );
  const activeMatcher = RELEASE_FILTERS.find((f) => f.key === filter)?.match || RELEASE_FILTERS[0].match;
  const filteredReleases = useMemo(
    () => visibleReleases.filter(activeMatcher),
    [visibleReleases, activeMatcher],
  );

  const achievementGroups = useMemo(() => {
    const groups = [];
    const byYear = new Map();
    for (const item of achievementsList.items) {
      const year = item.achievedOn.slice(0, 4);
      let grp = byYear.get(year);
      if (!grp) {
        grp = { year, items: [] };
        byYear.set(year, grp);
        groups.push(grp);
      }
      grp.items.push(item);
    }
    return groups;
  }, [achievementsList.items]);

  const upcomingDays = upcoming ? daysUntil(upcoming.releasedOn) : 0;

  const toggleYear = (year) => {
    setToggledYears((prev) => {
      const next = new Set(prev);
      if (next.has(year)) next.delete(year);
      else next.add(year);
      return next;
    });
  };

  return (
    <section
      className="scene"
      id="discography"
      data-section="discography"
      data-art="discography"
      data-accent="disco"
      aria-labelledby="disco-title"
    >
      <div className="scrim scrim--soft" aria-hidden="true" />
      <span className="bg-word" aria-hidden="true" style={{ right: '-3%', top: '12%' }}>MUSIC</span>
      <p className="v-text v-text--green" lang="ja" aria-hidden="true" style={{ left: '1.2%', bottom: '10%' }}>うたとあゆみ</p>

      <div className="scene__inner">
        <header className="sec-title reveal">
          <span className="sec-title__num"><small>NO.</small>03</span>
          <h2 className="sec-title__en" id="disco-title">
            <span data-title-text="">{t('discography.heading')}</span>{' '}
            <CloverSprite symbol="cl-leaf" className="cl cl--gold" />
          </h2>
          <p className="sec-title__ja" lang="ja">ディスコグラフィ・実績</p>
          <span className="sec-title__line" aria-hidden="true" />
        </header>

        <article className="paper surface--hero soon soon--wide stitch reveal" id="disco-soon" hidden={!upcoming}>
          {upcoming && (
            <>
              <span className="tape" />
              <span className="sticker sticker--pink soon__label">{t('discography.comingSoon')}</span>
              <div>
                <p className="soon__title">{upcoming.title}</p>
                {upcoming.note && <p className="ink-soft">{upcoming.note}</p>}
                <p className="date-chip">{t('discography.releaseOn', { date: formatDate(upcoming.releasedOn) })}</p>
              </div>
              <p className="soon__days">
                <b>{String(upcomingDays)}</b>
                <span>{t('discography.daysToGo')}</span>
              </p>
            </>
          )}
        </article>

        <div className="disco-comp">
          <div className="paper paper--grid disco-shelf reveal">
            <div className="filter-bar" role="group" aria-label={t('discography.title')}>
              {RELEASE_FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  className="filter-chip"
                  aria-pressed={String(filter === f.key)}
                  onClick={() => setFilter(f.key)}
                >
                  {t(f.labelKey)}
                </button>
              ))}
            </div>

            <div
              className="sleeves"
              id="disco-list"
              ref={discoList.containerRef}
              data-state={discoList.status}
              aria-label={t('discography.title')}
            >
              {discoList.status === 'loading' && (
                [1, 2, 3, 4].map((i) => <div key={i} className="skeleton skeleton--sleeve" aria-hidden="true" />)
              )}
              {discoList.status === 'error' && <StateNote kind="error" onRetry={discoList.load} />}
              {discoList.status === 'ready' && !filteredReleases.length && (
                <StateNote kind="empty" textKey="discography.empty" />
              )}
              {discoList.status === 'ready' && filteredReleases.length > 0 && filteredReleases.map((item) => {
                const type = t(`discography.types.${item.releaseType}`);
                const isPlaying = playingId === item.id;
                return (
                  <article key={item.id} className="sleeve" data-release-type={item.releaseType}>
                    <div className="sleeve__art">
                      <span className="sleeve__disc" aria-hidden="true" />
                      {item.youtubeId ? (
                        <img src={ytThumb(item.youtubeId, 'mqdefault')} alt="" loading="lazy" decoding="async" />
                      ) : (
                        <div className="sleeve__cover" aria-hidden="true">
                          <b>{type}</b>
                          <span>{item.title}</span>
                          <CloverSprite symbol="cl-round" className="cl cl--white" />
                        </div>
                      )}
                    </div>
                    <div className="sleeve__meta">
                      <p className="sleeve__kind">
                        {`${type} · `}
                        <time dateTime={item.releasedOn}>{formatDate(item.releasedOn)}</time>
                      </p>
                      <h3 className="sleeve__title">{item.title}</h3>
                      {item.note && <p className="sleeve__note">{item.note}</p>}
                      <div className="chips">
                        {item.youtubeId && (
                          <button
                            type="button"
                            className="chip"
                            style={{ border: 0 }}
                            aria-expanded={String(isPlaying)}
                            onClick={() => setPlayingId((prev) => (prev === item.id ? null : item.id))}
                          >
                            <Icon name={isPlaying ? 'x' : 'circle-play'} />
                            <span>{t(isPlaying ? 'discography.hidePreview' : 'discography.quickPlay')}</span>
                          </button>
                        )}
                      </div>
                      <LinkChips links={item.links} />
                    </div>
                    {isPlaying && item.youtubeId && (
                      <div className="sleeve__preview">
                        <iframe
                          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(item.youtubeId)}?autoplay=1&rel=0&playsinline=1`}
                          title={item.title}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                          referrerPolicy="strict-origin-when-cross-origin"
                        />
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            {discoList.status === 'ready' && !discoList.done && (
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <button
                  className="btn btn--ghost btn--sm"
                  type="button"
                  onClick={discoList.loadMore}
                >
                  {t('common.loadMore')}
                </button>
              </div>
            )}
          </div>

          <div className="paper paper--panel reveal">
            <p className="mini-title">
              <CloverSprite symbol="cl-leaf" className="cl" />
              <span className="mini-title__en">ACHIEVEMENTS</span>
              <span className="mini-title__ja" lang="ja">実績</span>
            </p>
            <ol
              className="timeline"
              id="achievements-list"
              ref={achievementsList.containerRef}
              data-state={achievementsList.status}
              aria-label={t('discography.achievements')}
            >
              {achievementsList.status === 'loading' && (
                [1, 2, 3].map((i) => (
                  <li key={i} className="skeleton" style={{ height: '38px' }} aria-hidden="true" />
                ))
              )}
              {achievementsList.status === 'error' && (
                <li><StateNote kind="error" onRetry={achievementsList.load} /></li>
              )}
              {achievementsList.status === 'ready' && !achievementGroups.length && (
                <li><StateNote kind="empty" textKey="discography.empty" /></li>
              )}
              {achievementsList.status === 'ready' && achievementGroups.length > 0 && (
                <>
                  {achievementGroups.map((group, idx) => {
                    const defaultOpen = idx < 2;
                    const isOpen = defaultOpen ? !toggledYears.has(group.year) : toggledYears.has(group.year);
                    return (
                      <Fragment key={group.year}>
                        <li style={{ display: 'contents' }}>
                          <button
                            type="button"
                            className="timeline__year-btn"
                            aria-expanded={String(isOpen)}
                            onClick={() => toggleYear(group.year)}
                          >
                            {isOpen
                              ? group.year
                              : t('discography.earlierYear', { year: group.year, count: group.items.length })}
                          </button>
                        </li>
                        {isOpen && group.items.map((item) => (
                          <li key={item.id} className="timeline__item">
                            <CloverSprite symbol="cl-leaf" className="cl cl--pink" />
                            <time dateTime={item.achievedOn}>{formatDate(item.achievedOn).slice(5)}</time>
                            <p>
                              {item.linkUrl ? (
                                <ExternalLinkChip url={item.linkUrl} label={item.text} />
                              ) : (
                                <span>{item.text}</span>
                              )}
                            </p>
                          </li>
                        ))}
                      </Fragment>
                    );
                  })}
                  {!achievementsList.done && (
                    <li style={{ marginTop: 'var(--s-2)' }}>
                      <button
                        className="btn btn--ghost btn--sm"
                        type="button"
                        onClick={achievementsList.loadMore}
                      >
                        {t('common.loadMore')}
                      </button>
                    </li>
                  )}
                </>
              )}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
