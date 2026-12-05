import { useI18n } from '../../shared/i18n.jsx';

export function StateNote({ kind = 'empty', textKey, onRetry }) {
  const { t } = useI18n();
  const resolvedKey = textKey || (kind === 'error' ? 'common.retry' : 'news.empty');
  return (
    <div className="paper state-note" role={kind === 'error' ? 'alert' : undefined}>
      <img src="/assets/img/mascot-front-240.webp" alt="" loading="lazy" width={240} height={204} />
      <p>{t(resolvedKey)}</p>
      {onRetry && (
        <button className="btn btn--ghost btn--sm" type="button" aria-label={t('common.retry')} onClick={onRetry}>
          ↻
        </button>
      )}
    </div>
  );
}
