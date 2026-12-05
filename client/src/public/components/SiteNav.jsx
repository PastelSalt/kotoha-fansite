import { useCallback, useEffect, useRef, useState } from 'react';
import { useI18n, LangPill } from '../../shared/i18n.jsx';
import { confettiBurst } from '../lib/fx.js';
import { onScrollVelocity, pageProgress } from '../lib/scrollLife.js';
import { CloverSprite } from './CloverSprite.jsx';
import { MotionToggle } from './MotionToggle.jsx';

const NAV_ITEMS = ['home', 'about', 'news', 'discography', 'gallery'];

export function SiteNav({ activeSection, menuOpen, onOpenMenu, onPickLanguage }) {
  const { t, lang } = useI18n();
  const linksRef = useRef(null);
  const meterRef = useRef(null);
  const [dotState, setDotState] = useState({ visible: true, x: 0 });

  const updateDot = useCallback(() => {
    const linksEl = linksRef.current;
    if (!linksEl) return;
    const link = linksEl.querySelector(`a[data-nav-link="${activeSection}"]`);
    if (!link || link.offsetParent === null) {
      setDotState((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }
    const nextX = link.offsetLeft + link.offsetWidth / 2 - 8;
    setDotState({ visible: true, x: nextX });
  }, [activeSection]);

  useEffect(() => {
    updateDot();
  }, [updateDot, lang]);

  useEffect(() => {
    const linksEl = linksRef.current;
    if (!linksEl) return undefined;
    const ro = new ResizeObserver(updateDot);
    ro.observe(linksEl);
    window.addEventListener('resize', updateDot);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateDot);
    };
  }, [updateDot]);

  useEffect(() => {
    const meter = meterRef.current;
    if (!meter) return undefined;
    let last = '';
    const update = () => {
      const v = pageProgress().toFixed(3);
      if (v !== last) {
        last = v;
        meter.style.setProperty('--fill', v);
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
          onClick={(e) => confettiBurst(e.currentTarget)}
        >
          <img src="/assets/img/logo-500.webp" alt="Kotoha — home" width={500} height={144} />
        </a>
        <ul className="nav-pill__links" id="nav-links" ref={linksRef}>
          {NAV_ITEMS.map((id) => (
            <li key={id}>
              <a
                href={`#${id}`}
                data-nav-link={id}
                aria-current={activeSection === id ? 'true' : undefined}
              >
                {t(`nav.${id}`)}
              </a>
            </li>
          ))}
          <li
            className="nav-pill__dot"
            aria-hidden="true"
            style={{
              '--dot-x': `${dotState.x}px`,
              opacity: dotState.visible ? 1 : 0,
            }}
          >
            <CloverSprite symbol="cl-leaf" className="cl cl--pink" />
          </li>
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
      </nav>
    </header>
  );
}
