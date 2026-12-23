import { useI18n } from '../../shared/i18n.jsx';
import { Icon } from './CloverSprite.jsx';

const DOCK_ITEMS = [
  ['home', 'home'],
  ['about', 'user'],
  ['news', 'newspaper'],
  ['discography', 'disc'],
  ['gallery', 'image'],
];

export function MobileDock({ activeSection, hidden = false }) {
  const { t } = useI18n();

  return (
    <nav
      className="mobile-dock"
      id="mobile-dock"
      aria-label={t('a11y.mainNav')}
      hidden={hidden}
    >
      {DOCK_ITEMS.map(([id, icon]) => {
        const isCurrent = activeSection === id || (id === 'home' && activeSection === 'pulse');
        return (
          <a
            key={id}
            href={`#${id}`}
            data-dock-link={id}
            aria-current={isCurrent ? 'true' : undefined}
          >
            <Icon name={icon} />
            <span>{t(`navShort.${id}`)}</span>
          </a>
        );
      })}
    </nav>
  );
}
