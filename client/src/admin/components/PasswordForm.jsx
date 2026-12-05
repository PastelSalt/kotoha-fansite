import { useState } from 'react';
import { useI18n } from '../../shared/i18n.jsx';
import { useAdminUi } from '../context/AdminUiContext.jsx';
import { api, errorText, fieldErrorText } from '../lib/api.js';

const CLIENT_RULES = ['min_length', 'contains_username', 'same_as_current', 'mismatch'];
const SERVER_RULES = ['guessable', 'leaked'];

export function PasswordForm({ forced = false, username, onDone }) {
  const { t } = useI18n();
  const { toast } = useAdminUi();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverFailedRules, setServerFailedRules] = useState([]);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const ruleState = (rule) => {
    if (SERVER_RULES.includes(rule)) {
      return serverFailedRules.includes(rule) ? false : null;
    }
    if (!newPassword) return null;
    switch (rule) {
      case 'min_length': return newPassword.length >= 12;
      case 'contains_username': return !username || !newPassword.toLowerCase().includes(username.toLowerCase());
      case 'same_as_current': return !currentPassword || newPassword !== currentPassword;
      case 'mismatch': return confirmPassword ? newPassword === confirmPassword : null;
      default: return null;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    setServerFailedRules([]);
    setFormError('');

    if (newPassword !== confirmPassword) {
      setFieldErrors({ confirmPassword: 'mismatch' });
      return;
    }

    setSaving(true);
    try {
      const { user } = await api('auth/change-password', {
        method: 'POST',
        body: { currentPassword, newPassword },
      });
      toast(t('password.changed'));
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onDone?.(user);
    } catch (err) {
      if (err.fields) {
        setFieldErrors(err.fields);
        setServerFailedRules([].concat(err.fields.newPassword || []));
      } else {
        setFormError(errorText(err));
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="form" noValidate onSubmit={handleSubmit}>
      <div className={`field${fieldErrors.currentPassword ? ' has-error' : ''}`} data-field="currentPassword">
        <label htmlFor="pw-current">{t(forced ? 'password.currentTemp' : 'password.current')}</label>
        <input
          id="pw-current"
          name="currentPassword"
          type="password"
          required
          autoComplete="current-password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
        />
        {fieldErrors.currentPassword && (
          <p className="field__error">{fieldErrorText(fieldErrors.currentPassword, 'password')}</p>
        )}
      </div>

      <div className={`field${fieldErrors.newPassword ? ' has-error' : ''}`} data-field="newPassword">
        <label htmlFor="pw-new">{t('password.new')}</label>
        <input
          id="pw-new"
          name="newPassword"
          type="password"
          required
          maxLength={128}
          autoComplete="new-password"
          value={newPassword}
          onChange={(e) => {
            setNewPassword(e.target.value);
            setServerFailedRules([]);
          }}
        />
        {fieldErrors.newPassword && (
          <p className="field__error">{fieldErrorText(fieldErrors.newPassword, 'password')}</p>
        )}
      </div>

      <div className={`field${fieldErrors.confirmPassword ? ' has-error' : ''}`} data-field="confirmPassword">
        <label htmlFor="pw-confirm">{t('password.confirm')}</label>
        <input
          id="pw-confirm"
          name="confirmPassword"
          type="password"
          required
          maxLength={128}
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />
        {fieldErrors.confirmPassword && (
          <p className="field__error">{fieldErrorText(fieldErrors.confirmPassword, 'password')}</p>
        )}
      </div>

      <div>
        <p className="field__label">{t('password.rulesTitle')}</p>
        <ul className="rules" aria-live="polite">
          {[...CLIENT_RULES, ...SERVER_RULES].map((rule) => {
            const s = ruleState(rule);
            const cls = s === true ? 'ok' : s === false ? 'bad' : undefined;
            return <li key={rule} className={cls} data-rule={rule}>{t(`password.${rule}`)}</li>;
          })}
        </ul>
      </div>

      {formError && <p className="form-error" role="alert">{formError}</p>}

      <button className="btn btn--primary" type="submit" disabled={saving}>
        {saving ? t('common.saving') : t('password.submit')}
      </button>
    </form>
  );
}
