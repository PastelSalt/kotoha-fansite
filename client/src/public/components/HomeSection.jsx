import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../shared/i18n.jsx';
import { SOCIALS } from '../data.js';
import { isRecent } from '../lib/format.js';
import { buildStreamIcs, isStreamDayJst, nextStream, pad2 } from '../lib/countdown.js';
import { getJstSpecialDay } from '../lib/fx.js';
import { startMarquee } from '../lib/marquee.js';
import { CloverSprite, Icon } from './CloverSprite.jsx';
import { NewsNote } from './NewsNote.jsx';
import { SocialList } from './SocialList.jsx';
import { StateNote } from './StateNote.jsx';
import { VideoPolaroid } from './VideoPolaroid.jsx';

function computeCountdown(now = Date.now()) {
  const s = nextStream(now);
  if (!s) return { live: false, digits: ['00', '00', '00', '00'], days: 0, h: 0, m: 0, start: null };
  if (s.live) return { live: true, digits: ['00', '00', '00', '00'], days: 0, h: 0, m: 0, start: s.start };
  let diff = Math.max(0, Math.floor((s.start - now) / 1000));
  const days = Math.floor(diff / 86400); diff %= 86400;
  const h = Math.floor(diff / 3600); diff %= 3600;
  const m = Math.floor(diff / 60);
  const sec = diff % 60;
  return {
    live: false,
    digits: [days, h, m, sec].map(pad2),
    days,
    h,
    m,
    start: s.start,
  };
}

export function HomeSection({ homeData, homeStatus, onRetryHome, motionStarted }) {
  const { t, lang } = useI18n();
  const [clock, setClock] = useState(() => computeCountdown());
  const [spotlightTab, setSpotlightTab] = useState('video');
  const [copiedTime, setCopiedTime] = useState(false);
  const marqueeRef = useRef(null);
  const prevDigitsRef = useRef(clock.digits);
  const [flipKeys, setFlipKeys] = useState([0, 0, 0, 0]);

  useEffect(() => {
    const id = setInterval(() => {
      const next = computeCountdown();
      setClock(next);
      setFlipKeys((prev) =>
        next.digits.map((val, i) => (val !== prevDigitsRef.current[i] ? prev[i] + 1 : prev[i])),
      );
      prevDigitsRef.current = next.digits;
    }, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!motionStarted || !marqueeRef.current) return undefined;
    return startMarquee(marqueeRef.current);
  }, [motionStarted]);

  const specialDay = getJstSpecialDay();
  const isTonight = !clock.live && isStreamDayJst();

  const localTimeStr = clock.start
    ? new Intl.DateTimeFormat(lang, { weekday: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(clock.start))
    : '';
  const localTooltip = localTimeStr ? t('home.streamLocal', { time: localTimeStr }) : '';

  const units = t('home.units');
  const srText = clock.live
    ? t('home.streamLive')
    : `${t('home.nextStream')}: ${clock.days} ${units?.d || 'd'}, ${clock.h} ${units?.h || 'h'}, ${clock.m} ${units?.m || 'm'}`;

  const handleCopyLocalTime = async () => {
    if (!localTimeStr) return;
    try {
      await navigator.clipboard.writeText(`${localTimeStr} (${t('home.streamSchedule')})`);
      setCopiedTime(true);
      setTimeout(() => setCopiedTime(false), 1600);
    } catch { /* clipboard blocked */ }
  };

  const handleDownloadIcs = () => {
    if (!clock.start) return;
    const blob = new Blob([buildStreamIcs(clock.start)], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kotoha-stream.ics';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const latestNews = homeData?.news || [];
  const leadHeadline = latestNews[0] || null;
  const liveChannels = SOCIALS.filter((s) => s.id === 'twitcasting' || s.id === 'twitch');

  return (
    <section
      className="scene scene--home"
      id="home"
      data-section="home"
      data-art="home"
      data-accent="home"
      aria-label="Home"
    >
      <div className="scrim scrim--home" aria-hidden="true" />
      <span className="bg-word bg-word--home" aria-hidden="true">KOTOHA</span>

      <div className="deco" aria-hidden="true">
        <CloverSprite symbol="cl-leaf" className="cl deco-parallax float" style={{ '--d': 0, left: '44%', top: '16%', width: '36px', height: '36px' }} />
        <CloverSprite symbol="cl-leaf" className="cl cl--pink float" style={{ '--d': 1.2, left: '58%', top: '68%', width: '28px', height: '28px' }} />
        <CloverSprite symbol="cl-leaf" className="cl cl--gold float" style={{ '--d': 0.6, left: '62%', top: '20%', width: '24px', height: '24px' }} />
        <CloverSprite symbol="spark" className="spark spark--gold twinkle" style={{ '--d': 0.2, left: '42%', top: '42%' }} />
        <CloverSprite symbol="spark" className="spark spark--pink twinkle" style={{ '--d': 1, left: '63%', top: '48%', width: '22px', height: '22px' }} />
        <CloverSprite symbol="heart" className="heart float" style={{ '--d': 0.9, left: '49%', top: '60%' }} />
      </div>

      {specialDay && (
        <p className="special-banner reveal-pop">
          {t(specialDay === 'birthday' ? 'home.birthdayBanner' : 'home.anniversaryBanner')}
        </p>
      )}

      <div className="home-comp">
        <div className="home-comp__left">
          <div className="home-brand">
            <img
              className="home-brand__logo reveal-pop"
              src="/assets/img/logo-1000.webp"
              srcSet="/assets/img/logo-500.webp 500w, /assets/img/logo-1000.webp 1000w"
              sizes="(min-width: 1100px) 390px, 85vw"
              alt="Kotoha"
              width={1000}
              height={288}
            />
            <p className="home-brand__role">
              <CloverSprite symbol="cl-leaf" className="cl" />
              <span>{`HaKoniwalily · ${t('home.unitHoney')} · ${t('home.unitVtuber')}`}</span>
            </p>
          </div>

          <div className="home-art-window" aria-hidden="true" />

          <SocialList items={SOCIALS} className="socials reveal" />

          <div className="home-stream reveal">
            <article
              className={`paper surface--hero ticket stitch${clock.live ? ' is-live' : ''}`}
              id="ticket"
              data-live={String(clock.live)}
            >
              <div className="ticket__stub"><span>{t('home.nextStream')}</span></div>
              <div className="ticket__body">
                <div className="ticket__top-row">
                  <p className="ticket__label" id="stream-schedule" title={localTooltip}>{t('home.streamSchedule')}</p>
                  {isTonight && <span className="ticket__tonight">{t('home.tonight')}</span>}
                </div>

                <div className="flip" id="flip" aria-hidden="true">
                  <span className="flip__unit">
                    <span className={`flip__num${flipKeys[0] ? ' is-flipping' : ''}`} key={`d-${flipKeys[0]}`}>{clock.digits[0]}</span>
                    <small>{t('home.unitsShort.d')}</small>
                  </span>
                  <span className="flip__sep">:</span>
                  <span className="flip__unit">
                    <span className={`flip__num${flipKeys[1] ? ' is-flipping' : ''}`} key={`h-${flipKeys[1]}`}>{clock.digits[1]}</span>
                    <small>{t('home.unitsShort.h')}</small>
                  </span>
                  <span className="flip__sep">:</span>
                  <span className="flip__unit">
                    <span className={`flip__num${flipKeys[2] ? ' is-flipping' : ''}`} key={`m-${flipKeys[2]}`}>{clock.digits[2]}</span>
                    <small>{t('home.unitsShort.m')}</small>
                  </span>
                  <span className="flip__sep">:</span>
                  <span className="flip__unit">
                    <span className={`flip__num${flipKeys[3] ? ' is-flipping' : ''}`} key={`s-${flipKeys[3]}`}>{clock.digits[3]}</span>
                    <small>{t('home.unitsShort.s')}</small>
                  </span>
                </div>
                <p className="visually-hidden" id="stream-sr" aria-live="off">{srText}</p>
                <span className="ticket__live">{t('home.live')}</span>

                {clock.live ? (
                  <div className="ticket__live-links">
                    {liveChannels.map((ch) => (
                      <a key={ch.id} className="chip" href={ch.url} target="_blank" rel="noopener noreferrer">
                        <span>{`${t('home.liveChannels')}: ${ch.label}`}</span>
                        <Icon name="external" />
                      </a>
                    ))}
                  </div>
                ) : (
                  <div className="stream-actions">
                    {localTimeStr && (
                      <button className="btn btn--ghost btn--sm" type="button" onClick={handleCopyLocalTime}>
                        {copiedTime ? t('common.copied') : `${t('home.copyLocalTime')}: ${localTimeStr}`}
                      </button>
                    )}
                    {clock.start && (
                      <button className="chip chip--btn" type="button" onClick={handleDownloadIcs}>
                        {t('home.addCalendar')}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </article>
          </div>
        </div>

        <div className="home-comp__right spotlight">
          <div className="spotlight__bar reveal">
            <header className="mini-title">
              <CloverSprite symbol="cl-leaf" className="cl cl--pink" />
              <span className="mini-title__en">
                {spotlightTab === 'video' ? t('home.spotlightVideo') : t('home.spotlightNews')}
              </span>
              <span className="mini-title__ja" lang="ja">
                {spotlightTab === 'video' ? '最新作' : '最新情報'}
              </span>
            </header>
            <div className="spotlight__tabs" role="tablist" aria-label="Home spotlight">
              <button
                type="button"
                role="tab"
                aria-selected={spotlightTab === 'video'}
                onClick={() => setSpotlightTab('video')}
              >
                {t('home.spotlightVideo')}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={spotlightTab === 'news'}
                onClick={() => setSpotlightTab('news')}
              >
                {t('home.spotlightNews')}
              </button>
            </div>
          </div>

          {spotlightTab === 'video' ? (
            <>
              {leadHeadline && (
                <button
                  type="button"
                  className="spotlight__headline-pill reveal"
                  onClick={() => setSpotlightTab('news')}
                >
                  <b>{t('news.new')}</b>
                  <span>{leadHeadline.headline}</span>
                </button>
              )}
              <div className="home-video reveal">
                <span className="stamp stamp--pickup home-video__stamp">{t('home.pickUp')}</span>
                <div id="home-video" data-state={homeStatus}>
                  {homeStatus === 'loading' && <div className="skeleton skeleton--video" aria-hidden="true" />}
                  {homeStatus === 'error' && <StateNote kind="error" onRetry={onRetryHome} />}
                  {homeStatus === 'ready' && (
                    homeData?.video ? (
                      <VideoPolaroid
                        key={homeData.video.youtubeId}
                        video={homeData.video}
                        label={t('video.latest')}
                        rot={1}
                      />
                    ) : (
                      <StateNote kind="empty" textKey="video.empty" />
                    )
                  )}
                </div>
                <span className="bubble home-video__bubble">{t('home.bubbleVideo')}</span>
              </div>
              {/* Keep #home-news mountable/auditable in error state even on video tab */}
              {homeStatus === 'error' && (
                <div id="home-news" data-state="error" className="visually-hidden">
                  <StateNote kind="error" onRetry={onRetryHome} />
                </div>
              )}
            </>
          ) : (
            <div className="spotlight__news" id="home-news" data-state={homeStatus}>
              {homeStatus === 'loading' && <div className="skeleton skeleton--note" aria-hidden="true" />}
              {homeStatus === 'error' && <StateNote kind="error" onRetry={onRetryHome} />}
              {homeStatus === 'ready' && (
                latestNews.length ? (
                  <>
                    {latestNews.map((n, i) => (
                      <NewsNote
                        key={n.id}
                        item={n}
                        isNew={i === 0 && isRecent(n.postedOn)}
                        tape={i === 1}
                      />
                    ))}
                    <a className="btn btn--ghost btn--sm spotlight__more" href="#news">
                      {t('news.readMore')} →
                    </a>
                  </>
                ) : (
                  <StateNote kind="empty" textKey="news.empty" />
                )
              )}
            </div>
          )}
        </div>
      </div>

      <div className="home-scroll-row">
        <a className="scroll-cue bob" href="#pulse" aria-label={t('a11y.scrollNext')}>
          <span>{t('common.scrollMore')}</span> ✿
        </a>
      </div>

      <div className="marquee" id="marquee" aria-hidden="true" ref={marqueeRef}>
        <div className="marquee__track">
          <span>KOTOHA ✿ ことは ✿ HaKoniwalily ✿ HoneyWorks ✿ Kotorisu 🍀 ✿ #ことらじ ✿ #ことぴく ✿&nbsp;</span>
          <span>KOTOHA ✿ ことは ✿ HaKoniwalily ✿ HoneyWorks ✿ Kotorisu 🍀 ✿ #ことらじ ✿ #ことぴく ✿&nbsp;</span>
        </div>
      </div>
    </section>
  );
}
