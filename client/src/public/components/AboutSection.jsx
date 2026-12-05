import { useI18n } from '../../shared/i18n.jsx';
import { boing, confettiBurst } from '../lib/fx.js';
import { CloverSprite } from './CloverSprite.jsx';

export function AboutSection() {
  const { t } = useI18n();
  const pills = t('about.pills');
  const tags = t('about.tags');

  return (
    <section
      className="scene"
      id="about"
      data-section="about"
      data-art="about"
      data-accent="about"
      aria-labelledby="about-title"
    >
      <div className="scrim scrim--soft" aria-hidden="true" />
      <span className="bg-word" aria-hidden="true" style={{ right: '-2%', bottom: '4%' }}>PROFILE</span>
      <p className="v-text v-text--green" lang="ja" aria-hidden="true" style={{ right: '1.5%', top: '18%' }}>ことはってどんな人？</p>
      <div className="scene__inner">
        <header className="sec-title reveal">
          <span className="sec-title__num"><small>NO.</small>01</span>
          <h2 className="sec-title__en" id="about-title">
            <span data-title-text="">{t('about.heading')}</span>{' '}
            <CloverSprite symbol="cl-leaf" className="cl" />
          </h2>
          <p className="sec-title__ja" lang="ja">プロフィール</p>
          <span className="sec-title__line" aria-hidden="true" />
        </header>

        <div className="about-comp">
          <div className="about-comp__card">
            <article className="paper profile stitch reveal" aria-labelledby="profile-name">
              <span className="tape" />
              <header className="profile__head">
                <img
                  className="profile__avatar"
                  src="/assets/img/profile-200.webp"
                  srcSet="/assets/img/profile-200.webp 200w, /assets/img/profile-400.webp 400w"
                  sizes="84px"
                  alt={t('about.avatarAlt')}
                  width={200}
                  height={200}
                  loading="lazy"
                />
                <div>
                  <h3 className="profile__name" id="profile-name">Kotoha <span lang="ja">ことは</span></h3>
                  <p className="profile__role">{t('about.role')}</p>
                  <p className="profile__units">
                    <span className="label-chip">HaKoniwalily</span>
                    <span className="label-chip">HoneyWorks</span>
                  </p>
                </div>
              </header>
              <dl className="facts" id="about-pills">
                {Array.isArray(pills) && pills.map((p, idx) => (
                  <div key={idx}>
                    <dt>{p.label}</dt>
                    <dd>{p.value}</dd>
                  </div>
                ))}
              </dl>
            </article>
          </div>

          <div className="about-comp__side">
            <div className="paper paper--lined lace about-bio reveal">
              <p>{t('about.bio1')}</p>
              <p>{t('about.bio2')}</p>
            </div>
            <div className="paper about-tags reveal">
              <p className="about-tags__title">
                <CloverSprite symbol="cl-leaf" className="cl cl--pink" />
                <span>{t('about.hashtags')}</span>
              </p>
              <p className="chips" id="about-tags">
                {Array.isArray(tags) && tags.map((tag) => (
                  <span key={tag} className="chip">{tag}</span>
                ))}
              </p>
            </div>
          </div>

          <div className="clover-stage reveal">
            <CloverSprite symbol="cl-round" className="cl cl--sky clover-stage__clover" />
            <button
              className="clover-stage__pose drift"
              type="button"
              data-pose=""
              aria-label={t('about.tapHint')}
              onClick={(e) => { boing(e.currentTarget); confettiBurst(e.currentTarget); }}
            >
              <img
                src="/assets/img/pose-450.webp"
                srcSet="/assets/img/pose-450.webp 450w, /assets/img/pose-900.webp 900w"
                sizes="(min-width: 900px) 300px, 60vw"
                alt={t('about.poseAlt')}
                width={1339}
                height={2400}
                loading="lazy"
                decoding="async"
              />
            </button>
            <CloverSprite symbol="spark" className="spark spark--gold twinkle" style={{ '--d': 0.3, position: 'absolute', left: '8%', top: '12%', width: '26px', height: '26px' }} />
            <CloverSprite symbol="spark" className="spark spark--pink twinkle" style={{ '--d': 1.1, position: 'absolute', right: '6%', top: '30%', width: '20px', height: '20px' }} />
            <span className="bubble bubble--left clover-stage__bubble">{t('about.fanMark')}</span>
          </div>
        </div>
      </div>
      <img className="mascot-peek deco-parallax" src="/assets/img/mascot-front-240.webp" alt="" width={240} height={204} style={{ right: '4%', bottom: '-6px' }} />
    </section>
  );
}
