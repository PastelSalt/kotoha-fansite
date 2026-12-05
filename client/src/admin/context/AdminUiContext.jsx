import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { useI18n } from '../../shared/i18n.jsx';
import { AdminIcon } from '../components/AdminIcon.jsx';

const UiContext = createContext(null);
const TOAST_ICONS = { ok: 'check', error: 'circle-alert', info: 'info' };

export function celebrateConfetti() {
  confetti({ particleCount: 60, spread: 70, origin: { y: 0.7 }, disableForReducedMotion: true });
}

export function AdminUiProvider({ children }) {
  const { t } = useI18n();
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
  const [confirmReason, setConfirmReason] = useState('');
  const confirmDialogRef = useRef(null);
  const toastUid = useRef(0);

  const toast = useCallback((message, kind = 'ok', ms = 3500) => {
    const id = ++toastUid.current;
    setToasts((prev) => [...prev, { id, message, kind, leaving: false }]);
    setTimeout(() => {
      setToasts((prev) => prev.map((x) => (x.id === id ? { ...x, leaving: true } : x)));
      setTimeout(() => {
        setToasts((prev) => prev.filter((x) => x.id !== id));
      }, 400);
    }, ms);
  }, []);

  const confirmAction = useCallback(({ title, message, confirmLabel, danger = false, withReason = false }) => {
    return new Promise((resolve) => {
      setConfirmReason('');
      setConfirmState({ title, message, confirmLabel: confirmLabel || t('common.confirm'), danger, withReason, resolve });
    });
  }, [t]);

  useEffect(() => {
    const dlg = confirmDialogRef.current;
    if (!confirmState || !dlg) return;
    if (!dlg.open) dlg.showModal();
  }, [confirmState]);

  const finishConfirm = (ok) => {
    const st = confirmState;
    confirmDialogRef.current?.close();
    setConfirmState(null);
    st?.resolve({ ok, reason: st.withReason ? confirmReason.trim() : '' });
  };

  return (
    <UiContext.Provider value={{ toast, confirmAction, celebrate: celebrateConfetti }}>
      {children}

      <div className="toasts" id="toasts" role="status" aria-live="polite">
        {toasts.map((item) => (
          <div
            key={item.id}
            className={`toast toast--${item.kind} animate__animated ${item.leaving ? 'animate__fadeOutDown' : 'animate__fadeInUp'}`}
            role={item.kind === 'error' ? 'alert' : undefined}
          >
            <span className="toast__icon" aria-hidden="true">
              <AdminIcon name={TOAST_ICONS[item.kind] || 'info'} />
            </span>
            <span>{item.message}</span>
          </div>
        ))}
      </div>

      <dialog
        className="dialog"
        ref={confirmDialogRef}
        aria-labelledby="confirm-dialog-title"
        onClose={() => {
          if (confirmState) finishConfirm(false);
        }}
      >
        {confirmState && (
          <form
            method="dialog"
            className="dialog__form"
            onSubmit={(e) => {
              e.preventDefault();
              finishConfirm(true);
            }}
          >
            <h2 className="dialog__title" id="confirm-dialog-title">{confirmState.title}</h2>
            <div className="dialog__body">
              <p>{confirmState.message}</p>
              {confirmState.withReason && (
                <div className="field">
                  <label htmlFor="confirm-reason">
                    {t('content.reason')} <small>({t('common.optional')})</small>
                  </label>
                  <input
                    id="confirm-reason"
                    maxLength={300}
                    value={confirmReason}
                    onChange={(e) => setConfirmReason(e.target.value)}
                  />
                </div>
              )}
            </div>
            <div className="dialog__actions">
              <button className="btn btn--ghost" type="button" onClick={() => finishConfirm(false)}>
                {t('common.cancel')}
              </button>
              <button
                className={`btn btn--${confirmState.danger ? 'danger' : 'primary'}`}
                type="submit"
              >
                {confirmState.confirmLabel}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </UiContext.Provider>
  );
}

export function useAdminUi() {
  return useContext(UiContext);
}
