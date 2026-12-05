import { useI18n } from '../../shared/i18n.jsx';
import { fieldErrorText } from '../lib/api.js';
import { AdminIcon } from './AdminIcon.jsx';

export const LINK_KEYS = ['watch', 'listen', 'details', 'tickets', 'official', 'shop'];

export function LinksEditor({ links = [], onChange, errorCodes }) {
  const { t } = useI18n();

  const updateRow = (idx, patch) => {
    onChange(links.map((row, i) => (i === idx ? { ...row, ...patch } : row)));
  };

  const removeRow = (idx) => {
    onChange(links.filter((_, i) => i !== idx));
  };

  const addRow = () => {
    if (links.length >= 3) return;
    onChange([...links, { url: '', labelKey: 'details' }]);
  };

  return (
    <div className={`field${errorCodes ? ' has-error' : ''}`} data-field="links">
      <span className="field__label">{t('content.fields.links')}</span>
      <div className="links-editor">
        {links.map((link, idx) => (
          <div key={idx} className="links-editor__row">
            <input
              type="url"
              placeholder={t('content.fields.linkUrl')}
              aria-label={t('content.fields.linkUrl')}
              value={link.url || ''}
              onChange={(e) => updateRow(idx, { url: e.target.value })}
            />
            <select
              aria-label={t('content.fields.links')}
              value={link.labelKey || 'details'}
              onChange={(e) => updateRow(idx, { labelKey: e.target.value })}
            >
              {LINK_KEYS.map((k) => (
                <option key={k} value={k}>{t(`content.linkLabels.${k}`)}</option>
              ))}
            </select>
            <button
              className="icon-btn"
              type="button"
              aria-label={t('content.fields.removeLink')}
              onClick={() => removeRow(idx)}
            >
              <AdminIcon name="x" />
            </button>
          </div>
        ))}
        {links.length < 3 && (
          <button className="btn btn--ghost btn--sm" type="button" onClick={addRow}>
            <AdminIcon name="plus" /> {t('content.fields.addLink')}
          </button>
        )}
      </div>
      {errorCodes && <p className="field__error">{fieldErrorText(errorCodes)}</p>}
    </div>
  );
}
