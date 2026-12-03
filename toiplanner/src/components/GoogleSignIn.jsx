import { useRef } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { isDemo } from '../services/app.js';

export default function GoogleSignIn({ busy, setBusy, onError }) {
  const pending = useRef(false);
  const { loginWithGoogle } = useAuth();
  const { t, te } = useI18n();
  if (isDemo) return null;
  const enter = async () => {
    if (busy || pending.current) return;
    pending.current = true;
    setBusy(true);
    onError('');
    try {
      await loginWithGoogle();
    } catch (error) {
      if (
        error.code !== 'auth/popup-closed-by-user' &&
        error.code !== 'auth/cancelled-popup-request'
      ) {
        onError(te(error.code || error.message));
      }
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };
  return (
    <button type="button" className="btn ghost" disabled={busy} onClick={enter}>
      {t('googleSignIn')}
    </button>
  );
}
