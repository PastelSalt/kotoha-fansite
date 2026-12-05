import { useEffect, useRef } from 'react';
import { useI18n, LangPill } from '../../shared/i18n.jsx';
import { SOCIALS } from '../data.js';
import { lockScroll, unlockScroll } from '../lib/scroll.js';
import { Icon } from './CloverSprite.jsx';
import { MotionToggle } from './MotionToggle.jsx';
import { SocialList } from './SocialList.jsx';

const NAV_ITEMS = ['home', 'about', 'news', 'discography', 'gallery'];

export function MobileMenu({ open, origin, activeSection, onClose, onPickLanguage }) {
  const { t } = useI18n();
  const menuRef = useRef(null);
  const closeBtnRef = useRef(null);

  useEffect(() => {
    const el = menuRef.current;
    if (!el) return;
    el.inert = !open;
    if (open) {
      lockScroll();
      closeBtnRef.current?.focus();
    } else {
      unlockScroll();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const mq = matchMedia('(min-width: 1121px)');
    const onMq = (e) => { if (e.matches) onClose(); };
    mq.addEventListener('change', onMq);
    return () => mq.removeEventListener('change', onMq);
  }, [open, onClose]);

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'Tab' && menuRef.current) {
      const f = [...menuRef.current.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')]
        .filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) {
        e.preventDefault();
        f.at(-1).focus();
      } else if (!e.shiftKey && document.activeElement === f.at(-1)) {
        e.preventDefault();
        f[0].focus();
      }
    }
  };

  return (
    <div
      ref={menuRef}
      className={`mobile-menu${open ? ' is-open' : ''}`}
      id="mobile-menu"
      role="dialog"
      aria-modal="true"
      aria-label={t('common.menu')}
      style={origin ? { '--menu-x': `${origin.x}px`, '--menu-y': `${origin.y}px` } : undefined}
      onKeyDown={handleKeyDown}
    >
      <button
        ref={closeBtnRef}
        className="mobile-menu__close"
        type="button"
        data-menu-close=""
        aria-label={t('a11y.closeMenu')}
        onClick={onClose}
      >
        <Icon name="x" />
      </button>
      <img className="mobile-menu__logo" src="/assets/img/logo-500.webp" alt="Kotoha" width={500} height={144} />
      <nav className="mobile-menu__nav" aria-label={t('a11y.mainNav')}>
        <ul>
          {NAV_ITEMS.map((id) => (
            <li key={id}>
              <a
                href={`#${id}`}
                data-nav-link={id}
                aria-current={activeSection === id ? 'true' : undefined}
                onClick={onClose}
              >
                {t(`nav.${id}`)}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <SocialList items={SOCIALS} />
      <div className="mobile-menu__row">
        <LangPill onPick={onPickLanguage} />
        <MotionToggle />
      </div>
      <div className="mobile-menu__credit">
        <img
          src="/assets/img/moekoworks-360.webp"
          srcSet="/assets/img/moekoworks-360.webp 360w, /assets/img/moekoworks-707.webp 707w"
          sizes="220px"
          alt="Moeko Works"
          width={707}
          height={149}
          loading="lazy"
        />
        <span>{t('loader.credit')}</span>
      </div>
    </div>
  );
}
