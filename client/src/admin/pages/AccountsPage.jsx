import { useCallback, useEffect, useRef, useState } from 'react';
import { useI18n } from '../../shared/i18n.jsx';
import { useAdminUi } from '../context/AdminUiContext.jsx';
import { api, errorText, formatDateTime } from '../lib/api.js';
import { AdminIcon, PageHead, StateBox } from '../components/AdminIcon.jsx';

function SecretDialog({ secret, onClose }) {
  const { t } = useI18n();
  const dlgRef = useRef(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (dlgRef.current && !dlgRef.current.open) dlgRef.current.showModal();
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`${secret.account.username}\n${secret.tempPassword}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch { /* selectable text */ }
  };

  return (
    <dialog className="dialog" ref={dlgRef} aria-labelledby="secret-dialog-title" onClose={onClose}>
      <form className="dialog__form" method="dialog" onSubmit={(e) => { e.preventDefault(); onClose(); }}>
        <h2 className="dialog__title" id="secret-dialog-title">{t(secret.titleKey)}</h2>
        <div className="dialog__body">
          <p>{t('accounts.createdInfo')}</p>
          <div className="secret">
            <div className="secret__row">
              <strong>{`${t('accounts.username')}:`}</strong>
              <code>{secret.account.username}</code>
            </div>
            <div className="secret__row">
              <strong>{`${t('accounts.tempPassword')}:`}</strong>
              <code>{secret.tempPassword}</code>
            </div>
            <button className="btn btn--ghost btn--sm" type="button" onClick={handleCopy}>
              {copied ? t('common.copied') : t('common.copy')}
            </button>
          </div>
        </div>
        <div className="dialog__actions">
          <button className="btn btn--primary" type="submit">{t('common.close')}</button>
        </div>
      </form>
    </dialog>
  );
}

export function AccountsPage() {
  const { t } = useI18n();
  const { toast, confirmAction } = useAdminUi();
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('loading');
  const [errMsg, setErrMsg] = useState('');
  const [creating, setCreating] = useState(false);
  const [secret, setSecret] = useState(null);

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const res = await api('admin/accounts');
      setItems(res.items);
      setStatus('ready');
    } catch (err) {
      setErrMsg(errorText(err));
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async () => {
    setCreating(true);
    try {
      const { account, tempPassword } = await api('admin/accounts', { method: 'POST' });
      setSecret({ titleKey: 'accounts.createdTitle', account, tempPassword });
      load();
    } catch (err) {
      toast(errorText(err), 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleReset = async (a) => {
    const { ok } = await confirmAction({
      title: t('accounts.reset'),
      message: t('accounts.resetConfirm', { name: a.username }),
      confirmLabel: t('accounts.reset'),
    });
    if (!ok) return;
    try {
      const res = await api(`admin/accounts/${a.id}/reset-password`, { method: 'POST' });
      setSecret({ titleKey: 'accounts.resetTitle', account: res.account, tempPassword: res.tempPassword });
      load();
    } catch (err) {
      toast(errorText(err), 'error');
    }
  };

  const handleRemove = async (a) => {
    const { ok, reason } = await confirmAction({
      title: t('accounts.remove'),
      message: t('accounts.removeConfirm', { name: a.username }),
      confirmLabel: t('accounts.remove'),
      danger: true,
      withReason: true,
    });
    if (!ok) return;
    try {
      await api(`admin/accounts/${a.id}`, { method: 'DELETE', body: { reason } });
      toast(t('common.saved'));
      load();
    } catch (err) {
      toast(errorText(err), 'error');
    }
  };

  return (
    <div className="view__page">
      <PageHead
        titleKey="accounts.title"
        hintKey="accounts.hint"
        actions={(
          <button className="btn btn--primary" type="button" disabled={creating} onClick={handleCreate}>
            <AdminIcon name="user-plus" /> {t('accounts.create')}
          </button>
        )}
      />

      <div className="items">
        {status === 'loading' && [0, 1].map((i) => (
          <div key={i} className="skeleton" style={{ height: '76px' }} aria-hidden="true" />
        ))}
        {status === 'error' && (
          <StateBox
            text={errMsg}
            kind="error"
            action={<button className="btn btn--ghost btn--sm" type="button" onClick={load}>{t('common.retry')}</button>}
          />
        )}
        {status === 'ready' && items.map((a) => {
          const canManage = a.role === 'admin' && a.isActive;
          return (
            <article key={a.id} className={canManage ? 'item' : 'item item--plain'}>
              <span className={a.role === 'owner' ? 'item__icon' : 'item__icon item__icon--pink'}>
                <AdminIcon name={a.role === 'owner' ? 'crown' : 'user-round'} />
              </span>
              <div className="item__main">
                <p className="item__title">{a.username}</p>
                <p className="item__meta">
                  <span className={`pill pill--${a.role}`}>{t(`roles.${a.role}`)}</span>
                  {!a.isActive && <span className="pill pill--removed">{t('accounts.removed')}</span>}
                  {a.isActive && a.mustChangePassword && (
                    <span className="pill pill--warn">{t('accounts.mustChange')}</span>
                  )}
                  <span>
                    {`${t('accounts.lastLogin')}: ${a.lastLoginAt ? formatDateTime(a.lastLoginAt) : t('accounts.never')}`}
                  </span>
                </p>
              </div>
              {canManage && (
                <div className="item__actions">
                  <button className="btn btn--ghost btn--sm" type="button" onClick={() => handleReset(a)}>
                    <AdminIcon name="key-round" /> {t('accounts.reset')}
                  </button>
                  <button className="btn btn--danger-ghost btn--sm" type="button" onClick={() => handleRemove(a)}>
                    <AdminIcon name="user-x" /> {t('accounts.remove')}
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {secret && <SecretDialog secret={secret} onClose={() => setSecret(null)} />}
    </div>
  );
}
