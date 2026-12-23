import { useRef, useState } from 'react';
import { useI18n } from '../../shared/i18n.jsx';
import { formatDate, isRecent, ytThumb } from '../lib/format.js';
import { boing } from '../lib/fx.js';
import { CloverSprite } from './CloverSprite.jsx';
import { NewsNote } from './NewsNote.jsx';
import { StateNote } from './StateNote.jsx';
import { VideoPolaroid } from './VideoPolaroid.jsx';

export function NewsSection({ newsList, videosList }) {
  const { t } = useI18n();
  const [selectedVideoId, setSelectedVideoId] = useState(null);
  const playerRef = useRef(null);

  const videos = videosList.items;
  const activeVideo = videos.find((x) => x.youtubeId === selectedVideoId) || videos[0] || null;
  const activeId = activeVideo?.youtubeId || null;
  const [leadNews, ...restNews] = newsList.items;

  const handleSelectVideo = (video) => {
    setSelectedVideoId(video.youtubeId);
    boing(playerRef.current);
  };

  return (
    <section
      className="scene"
      id="news"
      data-section="news"
      data-art="news"
      data-accent="news"
      aria-labelledby="news-title"
    >
      <div className="scrim scrim--left" aria-hidden="true" />
      <span className="bg-word" aria-hidden="true" style={{ left: '-2%', bottom: '2%' }}>NEWS</span>
      <p className="v-text" lang="ja" aria-hidden="true" style={{ right: '1.5%', top: '16%' }}>ことはの最新情報</p>

      <div className="scene__inner">
        <header className="sec-title reveal">
          <span className="sec-title__num"><small>NO.</small>02</span>
          <h2 className="sec-title__en" id="news-title">
            <span data-title-text="">{t('news.heading')}</span>{' '}
            <CloverSprite symbol="cl-leaf" className="cl cl--pink" />
          </h2>
          <p className="sec-title__ja" lang="ja">ニュース</p>
          <span className="sec-title__line" aria-hidden="true" />
        </header>

        <div className="cinema">
          <div className="paper surface--hero cinema__stage reveal" ref={playerRef}>
            <div className="cinema__stage-meta">
              <p className="mini-title">
                <CloverSprite symbol="cl-leaf" className="cl cl--gold" />
                <span className="mini-title__en">LATEST WORKS</span>
                <span className="mini-title__ja" lang="ja">最新作</span>
              </p>
              {activeVideo && activeVideo === videos[0] && (
                <span className="label-chip">{t('video.latest')}</span>
              )}
            </div>

            <div id="news-player" data-state={videosList.status}>
              {videosList.status === 'loading' && (
                <div className="skeleton skeleton--video" aria-hidden="true" />
              )}
              {videosList.status === 'error' && <StateNote kind="error" onRetry={videosList.load} />}
              {videosList.status === 'ready' && (
                activeVideo ? (
                  <VideoPolaroid
                    key={activeVideo.youtubeId}
                    video={activeVideo}
                    label={null}
                    rot={0}
                  />
                ) : (
                  <StateNote kind="empty" textKey="video.empty" />
                )
              )}
            </div>
          </div>

          <aside className="paper cinema__playlist reveal" aria-label={t('video.list')}>
            <p className="mini-title">
              <CloverSprite symbol="cl-leaf" className="cl cl--pink" />
              <span className="mini-title__en">{t('video.playlistTitle')}</span>
            </p>

            <div
              className="cinema__rail"
              id="video-list"
              ref={videosList.containerRef}
              data-state={videosList.status}
              aria-label={t('video.list')}
            >
              {videosList.status === 'loading' && (
                [1, 2, 3].map((i) => (
                  <div key={i} className="skeleton" style={{ height: '72px' }} aria-hidden="true" />
                ))
              )}
              {videosList.status === 'error' && <StateNote kind="error" onRetry={videosList.load} />}
              {videosList.status === 'ready' && !videos.length && (
                <StateNote kind="empty" textKey="video.empty" />
              )}
              {videosList.status === 'ready' && videos.length > 0 && videos.map((v) => {
                const isActive = v.youtubeId === activeId;
                return (
                  <button
                    key={v.id}
                    className="cinema__item"
                    type="button"
                    aria-current={String(isActive)}
                    aria-label={v.title}
                    onClick={() => handleSelectVideo(v)}
                  >
                    <span className="cinema__thumb">
                      <img
                        src={ytThumb(v.youtubeId, 'mqdefault')}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        width={320}
                        height={180}
                      />
                      {isActive && <span className="cinema__now">{t('video.nowPlaying')}</span>}
                    </span>
                    <span className="cinema__item-info">
                      <span className="cinema__item-title">{v.title}</span>
                      {v.publishedAt && (
                        <time className="cinema__item-date" dateTime={v.publishedAt}>
                          {formatDate(v.publishedAt)}
                        </time>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            {videosList.status === 'ready' && !videosList.done && (
              <button
                className="btn btn--ghost btn--sm"
                type="button"
                onClick={videosList.loadMore}
              >
                {t('common.loadMore')}
              </button>
            )}
          </aside>
        </div>

        <div
          className="news-editorial"
          id="news-list"
          ref={newsList.containerRef}
          data-state={newsList.status}
          aria-label={t('news.title')}
        >
          {newsList.status === 'loading' && (
            <>
              <div className="skeleton skeleton--note" aria-hidden="true" />
              <div className="news-grid" aria-hidden="true">
                <div className="skeleton skeleton--note" />
                <div className="skeleton skeleton--note" />
              </div>
            </>
          )}
          {newsList.status === 'error' && <StateNote kind="error" onRetry={newsList.load} />}
          {newsList.status === 'ready' && !newsList.items.length && (
            <StateNote kind="empty" textKey="news.empty" />
          )}
          {newsList.status === 'ready' && leadNews && (
            <>
              <div className="news-lead">
                <NewsNote
                  item={leadNews}
                  isNew={isRecent(leadNews.postedOn)}
                  tape={false}
                />
              </div>
              {restNews.length > 0 && (
                <div className="news-grid">
                  {restNews.map((n, i) => (
                    <NewsNote
                      key={n.id}
                      item={n}
                      isNew={false}
                      tape={i % 2 === 1}
                    />
                  ))}
                </div>
              )}
              {!newsList.done && (
                <div className="news-more">
                  <button
                    className="btn btn--ghost"
                    type="button"
                    onClick={newsList.loadMore}
                  >
                    {t('common.loadMore')}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
