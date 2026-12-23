import { useEffect, useRef } from 'react';
import { useI18n, LangPill } from '../../shared/i18n.jsx';
import { confettiBurst } from '../lib/fx.js';
import { onScrollVelocity, pageProgress } from '../lib/scrollLife.js';
import { CloverSprite } from './CloverSprite.jsx';
import { MotionToggle } from './MotionToggle.jsx';

const NAV_ITEMS = ['home', 'about', 'news', 'discography', 'gallery'];

export function SiteNav({ activeSection, menuOpen, onOpenMenu, onPickLanguage, onDiscoverClover }) {
  const { t } = useI18n();
  const meterRef = useRef(null);
  const progressBarRef = useRef(null);

  useEffect(() => {
    const meter = meterRef.current;
    const bar = progressBarRef.current;
    if (!meter && !bar) return undefined;
    let last = '';
    const update = () => {
      const p = pageProgress();
      const v = p.toFixed(3);
      if (v !== last) {
        last = v;
        if (meter) meter.style.setProperty('--fill', v);
        if (bar) bar.style.width = `${Math.round(p * 1000) / 10}%`;
      }
    };
    update();
    return onScrollVelocity(update);
  }, []);

  return (
    <header className="site-nav">
      <nav className="nav-pill paper" aria-label={t('a11y.mainNav')}>
        <a
          className="nav-pill__logo"
          href="#home"
          data-nav-link="home"
          onClick={(e) => {
            confettiBurst(e.currentTarget);
            onDiscoverClover?.('logo');
          }}
        >
          <img src="/assets/img/logo-500.webp" alt="Kotoha — home" width={500} height={144} />
        </a>
        <ul className="nav-pill__links" id="nav-links">
          {NAV_ITEMS.map((id) => (
            <li key={id}>
              <a
                href={`#${id}`}
                data-nav-link={id}
                aria-current={activeSection === id || (id === 'home' && activeSection === 'pulse') ? 'true' : undefined}
              >
                {t(`nav.${id}`)}
              </a>
            </li>
          ))}
        </ul>
        <span className="clover-meter" id="nav-progress" aria-hidden="true" ref={meterRef}>
          <CloverSprite symbol="cl-leaf" className="cl clover-meter__base" />
          <CloverSprite symbol="cl-leaf" className="cl clover-meter__fill" />
        </span>
        <LangPill onPick={onPickLanguage} />
        <MotionToggle />
        <button
          className="menu-btn nav-pill__menu"
          type="button"
          data-menu-open=""
          aria-controls="mobile-menu"
          aria-expanded={menuOpen}
          onClick={(e) => onOpenMenu(e.currentTarget)}
        >
          <CloverSprite symbol="cl-leaf" className="cl" />
          <span>{t('common.menu')}</span>
        </button>
        <div className="nav-pill__progress" aria-hidden="true">
          <span ref={progressBarRef} />
        </div>
      </nav>
    </header>
  );
}
