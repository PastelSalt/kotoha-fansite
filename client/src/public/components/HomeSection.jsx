import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../shared/i18n.jsx';
import { SOCIALS } from '../data.js';
import { cloudinaryUrl, daysUntil, formatDate, isRecent } from '../lib/format.js';
import { nextStream, pad2 } from '../lib/countdown.js';
import { startMarquee } from '../lib/marquee.js';
import { CloverSprite } from './CloverSprite.jsx';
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

export function HomeSection({
  homeData,
  homeStatus,
  onRetryHome,
  upcoming,
  fanArtPick,
  motionStarted,
}) {
  const { t, lang } = useI18n();
  const [clock, setClock] = useState(() => computeCountdown());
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

  // Week strip (Monday-start Japan time)
  const jstNow = new Date(Date.now() + 9 * 3600e3);
  const dow = (jstNow.getUTCDay() + 6) % 7;
  const monday = Date.UTC(jstNow.getUTCFullYear(), jstNow.getUTCMonth(), jstNow.getUTCDate() - dow);
  const dayNames = t('home.days');
  const daysList = Array.isArray(dayNames) ? dayNames : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const localTooltip = clock.start
    ? t('home.streamLocal', {
        time: new Intl.DateTimeFormat(lang, { weekday: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(clock.start)),
      })
    : '';

  const units = t('home.units');
  const srText = clock.live
    ? t('home.streamLive')
    : `${t('home.nextStream')}: ${clock.days} ${units?.d || 'd'}, ${clock.h} ${units?.h || 'h'}, ${clock.m} ${units?.m || 'm'}`;

  const upcomingDays = upcoming ? daysUntil(upcoming.releasedOn) : 0;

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
        <CloverSprite symbol="cl-leaf" className="cl deco-parallax float" style={{ '--d': 0, left: '44%', top: '16%', width: '38px', height: '38px' }} />
        <CloverSprite symbol="cl-leaf" className="cl cl--pink float" style={{ '--d': 1.2, left: '60%', top: '74%', width: '30px', height: '30px' }} />
        <CloverSprite symbol="cl-leaf" className="cl cl--gold float" style={{ '--d': 0.6, left: '64%', top: '22%', width: '24px', height: '24px' }} />
        <CloverSprite symbol="spark" className="spark spark--gold twinkle" style={{ '--d': 0.2, left: '41%', top: '42%' }} />
        <CloverSprite symbol="spark" className="spark spark--pink twinkle" style={{ '--d': 1, left: '66%', top: '50%', width: '24px', height: '24px' }} />
        <CloverSprite symbol="spark" className="spark twinkle" style={{ '--d': 1.6, left: '52%', top: '88%' }} />
        <CloverSprite symbol="heart" className="heart float" style={{ '--d': 0.9, left: '48%', top: '66%' }} />
      </div>

      <div className="home-comp">
        <div className="home-comp__left">
          <div className="home-brand">
            <img
              className="home-brand__logo reveal-pop"
              src="/assets/img/logo-1000.webp"
              srcSet="/assets/img/logo-500.webp 500w, /assets/img/logo-1000.webp 1000w"
              sizes="(min-width: 1100px) 460px, 90vw"
              alt="Kotoha"
              width={1000}
              height={288}
            />
            <p className="home-brand__tag">
              <span className="label-chip">
                <CloverSprite symbol="cl-leaf" className="cl" />
                HaKoniwalily
              </span>
              <span className="label-chip">{t('home.unitHoney')}</span>
              <span className="label-chip">{t('home.unitVtuber')}</span>
            </p>
          </div>
          <SocialList items={SOCIALS} className="socials reveal" />

          <div className="home-stream reveal">
            <article className={`paper ticket stitch${clock.live ? ' is-live' : ''}`} id="ticket" data-live={String(clock.live)}>
              <div className="ticket__stub"><span>{t('home.nextStream')}</span></div>
              <div className="ticket__body">
                <p className="ticket__label" id="stream-schedule" title={localTooltip}>{t('home.streamSchedule')}</p>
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
              </div>
            </article>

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
                      {stream ? (today && clock.live ? t('home.live').replace(/[!！]$/, '') : '21:00') : ''}
                    </span>
                    {stream && <CloverSprite symbol="cl-leaf" className="cl" />}
                  </li>
                );
              })}
            </ol>
          </div>

          <article className="paper soon soon--mini stitch reveal" id="home-soon" hidden={!upcoming}>
            {upcoming && (
              <>
                <span className="tape tape--right" />
                <span className="sticker sticker--sm sticker--pink soon__label">{t('discography.comingSoon')}</span>
                <p className="soon__title">{upcoming.title}</p>
                <p className="soon__count">
                  {t('discography.inDays', { n: upcomingDays })} · {formatDate(upcoming.releasedOn)}
                </p>
              </>
            )}
          </article>

          <article className="paper paper--grid fanart reveal" id="home-fanart" hidden={!fanArtPick}>
            {fanArtPick && (
              <>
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
              </>
            )}
          </article>
        </div>

        <div className="home-comp__right">
          <header className="mini-title reveal">
            <CloverSprite symbol="cl-leaf" className="cl cl--pink" />
            <span className="mini-title__en">LATEST NEWS</span>
            <span className="mini-title__ja" lang="ja">最新情報</span>
          </header>
          <div className="home-notes" id="home-news" data-state={homeStatus}>
            {homeStatus === 'error' && <StateNote kind="error" onRetry={onRetryHome} />}
            {homeStatus === 'ready' && (
              homeData?.news?.length ? (
                homeData.news.map((n, i) => (
                  <NewsNote key={n.id} item={n} isNew={i === 0 && isRecent(n.postedOn)} tape={i === 1} />
                ))
              ) : (
                <StateNote kind="empty" textKey="news.empty" />
              )
            )}
          </div>
          <div className="home-video reveal">
            <span className="stamp stamp--pickup home-video__stamp">{t('home.pickUp')}</span>
            <div id="home-video" data-state={homeStatus}>
              {homeStatus === 'error' && <StateNote kind="error" onRetry={onRetryHome} />}
              {homeStatus === 'ready' && (
                homeData?.video ? (
                  <VideoPolaroid key={homeData.video.youtubeId} video={homeData.video} label={t('video.latest')} rot={1.5} />
                ) : (
                  <StateNote kind="empty" textKey="video.empty" />
                )
              )}
            </div>
            <span className="bubble home-video__bubble">{t('home.bubbleVideo')}</span>
          </div>
        </div>
      </div>

      <div className="badge-round home-badge" aria-hidden="true">
        <svg className="badge-round__text" viewBox="0 0 120 120">
          <defs><path id="badge-path" d="M60 60 m -45 0 a 45 45 0 1 1 90 0 a 45 45 0 1 1 -90 0" /></defs>
          <text><textPath href="#badge-path">KOTOHA ✿ FAN SITE ✿ ことは ✿ KOTORISU ✿</textPath></text>
        </svg>
        <CloverSprite symbol="cl-leaf" className="cl cl--pink" />
      </div>
      <a className="scroll-cue bob" href="#about" aria-label={t('a11y.scrollNext')}>
        <span>{t('common.scrollMore')}</span> ✿
      </a>

      <div className="marquee" id="marquee" aria-hidden="true" ref={marqueeRef}>
        <div className="marquee__track">
          <span>KOTOHA ✿ ことは ✿ HaKoniwalily ✿ HoneyWorks ✿ Kotorisu 🍀 ✿ #ことらじ ✿ #ことぴく ✿&nbsp;</span>
          <span>KOTOHA ✿ ことは ✿ HaKoniwalily ✿ HoneyWorks ✿ Kotorisu 🍀 ✿ #ことらじ ✿ #ことぴく ✿&nbsp;</span>
        </div>
      </div>
    </section>
  );
}
