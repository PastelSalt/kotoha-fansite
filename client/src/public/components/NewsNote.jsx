import { useI18n } from '../../shared/i18n.jsx';
import { formatDate } from '../lib/format.js';
import { CloverSprite } from './CloverSprite.jsx';
import { LinkChips } from './ExternalLinkChip.jsx';

export function NewsNote({ item, isNew = false, tape = false, links = true }) {
  const { t } = useI18n();
  return (
    <article className="paper note lean reveal">
      {tape ? <span className="tape" /> : <CloverSprite symbol="cl-leaf" className="cl cl--pink pin" />}
      {isNew && <span className="stamp">{t('news.new')}</span>}
      <time className="date-chip" dateTime={item.postedOn}>{formatDate(item.postedOn)}</time>
      <h3 className="note__title">{item.headline}</h3>
      <p className="note__text">{item.summary}</p>
      {links && (
        <LinkChips
          links={item.links}
          getTrackProps={(l) => ({
            'data-track': 'news_link_click',
            'data-track-type': 'news',
            'data-track-id': item.id,
            'data-track-target': l.labelKey,
          })}
        />
      )}
    </article>
  );
}
