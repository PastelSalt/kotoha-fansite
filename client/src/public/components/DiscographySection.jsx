import { Fragment } from 'react';
import { useI18n } from '../../shared/i18n.jsx';
import { daysUntil, formatDate, ytThumb } from '../lib/format.js';
import { CloverSprite } from './CloverSprite.jsx';
import { ExternalLinkChip, LinkChips } from './ExternalLinkChip.jsx';
import { StateNote } from './StateNote.jsx';

export function DiscographySection({ discoList, achievementsList, upcoming }) {
  const { t } = useI18n();
  const visibleReleases = discoList.items.filter((r) => r !== upcoming);
  const upcomingDays = upcoming ? daysUntil(upcoming.releasedOn) : 0;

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

        <article className="paper soon soon--wide stitch reveal" id="disco-soon" hidden={!upcoming}>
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
          <div className="paper paper--grid reveal">
            <div
              className="sleeves"
              id="disco-list"
              ref={discoList.containerRef}
              tabIndex={0}
              data-state={discoList.status}
              aria-label={t('discography.title')}
            >
              {discoList.status === 'error' && <StateNote kind="error" onRetry={discoList.load} />}
              {discoList.status === 'ready' && !visibleReleases.length && (
                <StateNote kind="empty" textKey="discography.empty" />
              )}
              {discoList.status === 'ready' && visibleReleases.length > 0 && (
                <>
                  {visibleReleases.map((item) => {
                    const type = t(`discography.types.${item.releaseType}`);
                    return (
                      <article key={item.id} className="sleeve">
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
                          <LinkChips links={item.links} />
                        </div>
                      </article>
                    );
                  })}
                  <div className="list-sentinel" ref={discoList.sentinelRef} aria-hidden="true" style={{ height: '1px' }} />
                </>
              )}
            </div>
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
              tabIndex={0}
              data-state={achievementsList.status}
              aria-label={t('discography.achievements')}
            >
              {achievementsList.status === 'error' && (
                <li><StateNote kind="error" onRetry={achievementsList.load} /></li>
              )}
              {achievementsList.status === 'ready' && !achievementsList.items.length && (
                <li><StateNote kind="empty" textKey="discography.empty" /></li>
              )}
              {achievementsList.status === 'ready' && achievementsList.items.length > 0 && (
                <>
                  {achievementsList.items.map((item, idx, all) => {
                    const year = item.achievedOn.slice(0, 4);
                    const showYear = idx === 0 || all[idx - 1].achievedOn.slice(0, 4) !== year;
                    return (
                      <Fragment key={item.id}>
                        {showYear && <li className="timeline__year">{year}</li>}
                        <li className="timeline__item">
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
                      </Fragment>
                    );
                  })}
                  <li className="list-sentinel" ref={achievementsList.sentinelRef} aria-hidden="true" style={{ height: '1px' }} />
                </>
              )}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
