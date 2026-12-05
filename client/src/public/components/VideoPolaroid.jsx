import { useState } from 'react';
import { useI18n } from '../../shared/i18n.jsx';
import { ytThumb } from '../lib/format.js';

export function VideoPolaroid({ video, label = null, rot = 1.5 }) {
  const { t } = useI18n();
  const [playing, setPlaying] = useState(false);

  return (
    <figure className="polaroid lean" style={{ '--polaroid-rot': `${rot}deg` }}>
      {label && <span className="ribbon">{label}</span>}
      {playing ? (
        <iframe
          className="polaroid__photo"
          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.youtubeId)}?autoplay=1&rel=0&playsinline=1`}
          title={video.title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <button
          className="polaroid__photo"
          type="button"
          aria-label={t('video.play', { title: video.title })}
          data-track="video_play"
          data-track-type="video"
          data-track-id={video.id}
          data-track-target={video.youtubeId}
          onClick={() => setPlaying(true)}
        >
          <img src={ytThumb(video.youtubeId)} alt="" loading="lazy" decoding="async" width={480} height={360} />
          <span className="play" aria-hidden="true" />
        </button>
      )}
      <figcaption>{video.title}</figcaption>
    </figure>
  );
}
