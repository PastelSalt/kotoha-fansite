import { useI18n } from '../../shared/i18n.jsx';
import { Icon } from './CloverSprite.jsx';

export function ExternalLinkChip({ url, label, trackProps = {} }) {
  const { t } = useI18n();
  return (
    <a className="chip" href={url} target="_blank" rel="noopener noreferrer" {...trackProps}>
      <span>{label}</span>
      <Icon name="external" />
      <span className="visually-hidden">{t('common.opensNewTab')}</span>
    </a>
  );
}

export function LinkChips({ links, getTrackProps }) {
  const { t } = useI18n();
  if (!links?.length) return null;
  return (
    <p className="chips">
      {links.map((l, idx) => (
        <ExternalLinkChip
          key={`${l.url}-${idx}`}
          url={l.url}
          label={t(`links.${l.labelKey}`)}
          trackProps={getTrackProps ? getTrackProps(l) : undefined}
        />
      ))}
    </p>
  );
}
