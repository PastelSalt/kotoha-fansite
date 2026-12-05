import { useI18n } from '../../shared/i18n.jsx';
import { CloverSprite } from './CloverSprite.jsx';

export function SocialList({ items, className = 'socials', id, ariaLabelKey = 'a11y.socials' }) {
  const { t } = useI18n();
  return (
    <ul className={className} id={id} aria-label={t(ariaLabelKey)}>
      {items.map((s) => (
        <li key={s.id}>
          <a
            className="social"
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={s.handle ? `${s.label} ${s.handle}` : s.label}
            data-track="outbound_click"
            data-track-type="social"
            data-track-target={s.id}
          >
            {s.icon ? (
              <img src={s.icon} alt="" width={96} height={96} loading="lazy" />
            ) : (
              <CloverSprite symbol="cl-leaf" className="cl" />
            )}
            <span>{s.handle || s.label}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
