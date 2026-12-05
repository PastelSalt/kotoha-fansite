import { useI18n } from '../../shared/i18n.jsx';
import { useAdminUi } from '../context/AdminUiContext.jsx';
import { api, errorText } from '../lib/api.js';
import { AdminClover, AdminIcon, PageHead } from '../components/AdminIcon.jsx';
import { PasswordForm } from '../components/PasswordForm.jsx';

export function AccountPage({ user, onPasswordChanged }) {
  const { t } = useI18n();
  const { toast } = useAdminUi();

  const handleSignOutOthers = async () => {
    try {
      await api('auth/logout-others', { method: 'POST' });
      toast(t('account.signedOutOthers'));
    } catch (err) {
      toast(errorText(err), 'error');
    }
  };

  return (
    <div className="view__page">
      <PageHead titleKey="account.title" />

      <section className="panel account-card">
        <span className="item__icon">
          <AdminClover variant={user.role === 'owner' ? '' : 'pink'} />
        </span>
        <p className="account-card__name">
          <span>{user.username}</span>
          <span className={`pill pill--${user.role}`}>{t(`roles.${user.role}`)}</span>
        </p>
        <button className="btn btn--ghost" type="button" onClick={handleSignOutOthers}>
          <AdminIcon name="log-out" /> {t('account.signOutOthers')}
        </button>
      </section>

      <section className="panel">
        <h2>
          <AdminIcon name="key-round" />
          <span>{t('password.submit')}</span>
        </h2>
        <PasswordForm username={user.username} onDone={onPasswordChanged} />
      </section>
    </div>
  );
}
