import { useRef, useState } from 'react';
import { useI18n } from '../../shared/i18n.jsx';
import { isRecent, ytThumb } from '../lib/format.js';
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

        <div className="news-comp">
          <div
            className="news-list"
            id="news-list"
            ref={newsList.containerRef}
            tabIndex={0}
            data-state={newsList.status}
            aria-label={t('news.title')}
          >
            {newsList.status === 'error' && <StateNote kind="error" onRetry={newsList.load} />}
            {newsList.status === 'ready' && !newsList.items.length && (
              <StateNote kind="empty" textKey="news.empty" />
            )}
            {newsList.status === 'ready' && newsList.items.length > 0 && (
              <>
                {newsList.items.map((n, i) => (
                  <NewsNote
                    key={n.id}
                    item={n}
                    isNew={i === 0 && isRecent(n.postedOn)}
                    tape={i % 3 === 1}
                  />
                ))}
                <div className="list-sentinel" ref={newsList.sentinelRef} aria-hidden="true" style={{ height: '1px' }} />
              </>
            )}
          </div>

          <div className="news-side">
            <p className="mini-title reveal">
              <CloverSprite symbol="cl-leaf" className="cl cl--gold" />
              <span className="mini-title__en">LATEST WORKS</span>
              <span className="mini-title__ja" lang="ja">最新作</span>
            </p>
            <div id="news-player" className="reveal" ref={playerRef} data-state={videosList.status}>
              {videosList.status === 'error' && <StateNote kind="error" onRetry={videosList.load} />}
              {videosList.status === 'ready' && (
                activeVideo ? (
                  <VideoPolaroid
                    key={activeVideo.youtubeId}
                    video={activeVideo}
                    label={activeVideo === videos[0] ? t('video.latest') : null}
                    rot={-1.5}
                  />
                ) : (
                  <StateNote kind="empty" textKey="video.empty" />
                )
              )}
            </div>
            <div
              className="film reveal"
              id="video-list"
              ref={videosList.containerRef}
              tabIndex={0}
              data-state={videosList.status}
              aria-label={t('video.list')}
            >
              {videosList.status === 'error' && <StateNote kind="error" onRetry={videosList.load} />}
              {videosList.status === 'ready' && !videos.length && (
                <StateNote kind="empty" textKey="video.empty" />
              )}
              {videosList.status === 'ready' && videos.length > 0 && (
                <>
                  {videos.map((v) => (
                    <button
                      key={v.id}
                      className="film__frame"
                      type="button"
                      aria-current={String(v.youtubeId === activeId)}
                      aria-label={v.title}
                      onClick={() => handleSelectVideo(v)}
                    >
                      <img
                        src={ytThumb(v.youtubeId, 'mqdefault')}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        width={320}
                        height={180}
                      />
                    </button>
                  ))}
                  <div
                    className="list-sentinel"
                    ref={videosList.sentinelRef}
                    aria-hidden="true"
                    style={{ flex: '0 0 1px', width: '1px' }}
                  />
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
