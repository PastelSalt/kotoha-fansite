import { useMemo } from 'react';
import { useI18n, LangPill } from '../../shared/i18n.jsx';
import { CREDITS, OFFICIAL_LINKS, SOCIALS } from '../data.js';
import { CloverSprite, Icon } from './CloverSprite.jsx';
import { MotionToggle } from './MotionToggle.jsx';
import { SocialList } from './SocialList.jsx';

export function Footer({ galleryItems, onPickLanguage, cloversFound = 0 }) {
  const { t } = useI18n();

  const officialItems = useMemo(
    () =>
      OFFICIAL_LINKS.map((l) => ({
        ...l,
        handle: '',
        icon: SOCIALS.find((s) => s.id === l.id)?.icon || null,
      })),
    [],
  );

  const { artists, anyUnknown } = useMemo(() => {
    const people = new Map();
    const unknownRe = /unknown|作者不明/i;
    let unknown = false;
    const add = (name, url) => {
      if (!name || name === 'AiceClass') return;
      if (unknownRe.test(name)) {
        unknown = true;
        return;
      }
      const key = name.toLowerCase();
      if (!people.has(key) || (!people.get(key).url && url)) people.set(key, { name, url });
    };
    Object.values(CREDITS).forEach((c) => {
      if (c) add(c.handle, c.url);
      else unknown = true;
    });
    galleryItems.forEach((g) => add(g.authorName, g.sourceUrl));
    return { artists: [...people.values()], anyUnknown: unknown };
  }, [galleryItems]);

  return (
    <footer className="foot" id="site-footer" data-section="footer">
      <div className="foot__inner">
        <div className="foot__brand">
          <img
            className="foot__logo"
            src="/assets/img/logo-500.webp"
            srcSet="/assets/img/logo-500.webp 500w, /assets/img/logo-1000.webp 1000w"
            sizes="190px"
            alt="Kotoha"
            width={1000}
            height={288}
            loading="lazy"
          />
          <p className="paper paper--lined">{t('footer.disclaimer')}</p>
          <p className="ink-soft">
            <span>{t('footer.contact')}</span>{' '}
            <a
              href="https://moekoworks.vercel.app/contact"
              target="_blank"
              rel="noopener"
              data-track="outbound_click"
              data-track-type="social"
              data-track-target="contact"
            >
              <span>{t('footer.contactLink')}</span> ↗
            </a>
          </p>
          <a
            className="maker-card"
            href="https://moekoworks.vercel.app/"
            target="_blank"
            rel="author noopener"
            data-track="outbound_click"
            data-track-type="social"
            data-track-target="maker"
          >
            <small>{t('footer.madeByLabel')}</small>
            <img
              src="/assets/img/moekoworks-360.webp"
              srcSet="/assets/img/moekoworks-360.webp 360w, /assets/img/moekoworks-707.webp 707w"
              sizes="200px"
              alt="Moeko Works — Kyle Zoleta's portfolio"
              width={707}
              height={149}
              loading="lazy"
            />
            <span className="maker-card__go">
              <span>{t('footer.seeMore')}</span> ↗
            </span>
          </a>
        </div>

        <nav aria-label={t('footer.sections')}>
          <p className="mini-title">
            <CloverSprite symbol="cl-leaf" className="cl" />
            <span className="mini-title__en">{t('footer.sections')}</span>
          </p>
          <ul className="foot__links">
            <li><a href="#home">{t('nav.home')}</a></li>
            <li><a href="#about">{t('nav.about')}</a></li>
            <li><a href="#news">{t('nav.news')}</a></li>
            <li><a href="#discography">{t('nav.discography')}</a></li>
            <li><a href="#gallery">{t('nav.gallery')}</a></li>
          </ul>
          <p className="foot__privacy">{t('footer.privacy')}</p>
          <p className="mini-title foot__sisters-title">
            <CloverSprite symbol="cl-leaf" className="cl cl--pink" />
            <span className="mini-title__en">{t('footer.sisters')}</span>
          </p>
          <ul className="foot__links">
            <li>
              <a
                href="https://hanon-fansite.vercel.app/"
                target="_blank"
                rel="noopener"
                data-track="outbound_click"
                data-track-type="social"
                data-track-target="sister-hanon"
              >
                Hanon 🐧
              </a>
            </li>
            <li>
              <a
                href="https://aqua-iro-archive.vercel.app/"
                target="_blank"
                rel="noopener"
                data-track="outbound_click"
                data-track-type="social"
                data-track-target="sister-aqua"
              >
                Aqua Iro Archive ⚓
              </a>
            </li>
            <li>
              <a
                href="https://moekoworks.vercel.app/"
                target="_blank"
                rel="noopener"
                data-track="outbound_click"
                data-track-type="social"
                data-track-target="maker"
              >
                Moeko Works
              </a>
            </li>
          </ul>
        </nav>

        <div>
          <p className="mini-title">
            <CloverSprite symbol="cl-leaf" className="cl cl--pink" />
            <span className="mini-title__en">{t('footer.official')}</span>
          </p>
          <SocialList items={officialItems} className="socials socials--stack" id="footer-links" />
        </div>

        <div>
          <p className="mini-title">
            <CloverSprite symbol="cl-leaf" className="cl cl--gold" />
            <span className="mini-title__en">{t('footer.credits')}</span>
          </p>
          <ul className="foot__credits" id="foot-credits">
            {artists.map(({ name, url }) => (
              <li key={name}>
                <CloverSprite symbol="cl-leaf" className="cl cl--pink" />
                {url ? (
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-track="gallery_credit_click"
                    data-track-type="gallery"
                  >
                    {name}
                  </a>
                ) : (
                  <span>{name}</span>
                )}
              </li>
            ))}
            <li>
              <CloverSprite symbol="cl-leaf" className="cl" />
              <span>{`${t('credits.model')}: © AiceClass`}</span>
            </li>
            <li>
              <CloverSprite symbol="cl-leaf" className="cl" />
              <span>{t('credits.design')}</span>
            </li>
            {anyUnknown && (
              <li>
                <CloverSprite symbol="cl-leaf" className="cl cl--gold" />
                <span>{t('common.artUnknown')}</span>
              </li>
            )}
          </ul>
          <p className="mini-title" style={{ marginTop: 'var(--s-5)' }}>
            <CloverSprite symbol="cl-leaf" className="cl cl--mint" />
            <span className="mini-title__en">{t('footer.settings')}</span>
          </p>
          <div className="pieces">
            <LangPill onPick={onPickLanguage} />
            <MotionToggle />
          </div>
        </div>
      </div>

      <div className="foot__bar">
        <a className="foot__by" href="https://moekoworks.vercel.app/" target="_blank" rel="author noopener">
          <span>{t('footer.madeBy')}</span> · 2026 ↗
        </a>
        <p className="clover-hunt" aria-live="polite">
          {[0, 1, 2].map((i) => (
            <CloverSprite
              key={i}
              symbol="cl-leaf"
              className={i < cloversFound ? 'cl cl--gold is-lit' : 'cl is-dim'}
            />
          ))}
          <span>{t('footer.cloverHunt', { n: cloversFound })}</span>
        </p>
        <a className="btn btn--ghost btn--sm" href="#home">
          <Icon name="arrow-up" /> <span>{t('footer.backToTop')}</span>
        </a>
      </div>
    </footer>
  );
}
