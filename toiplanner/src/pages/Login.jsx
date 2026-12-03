import { useState } from 'react';
import GoogleSignIn from '../components/GoogleSignIn.jsx';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Input, formValues } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { useAction } from '../hooks/useAction.js';
import { isDemo, loadDemo } from '../services/app.js';
import { DEMO_PASSWORD, DEMO_USERS } from '../services/seed.js';
export default function Login() {
  const { t, te } = useI18n();
  const { user, login } = useAuth();
  const from = useLocation().state?.from || '/dashboard';
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [run, seeding] = useAction();
  const enter = async (email, password) => {
    setBusy(true);
    setError('');
    try {
      await login(email, password);
    } catch (e) {
      setError(te(e.code || e.message));
    } finally {
      setBusy(false);
    }
  };
  if (user && !seeding) return <Navigate to={from} replace />;
  return (
    <section className="card narrow">
      <h1>{t('login')}</h1>
      <form
        onSubmit={(e) => {
          const v = formValues(e);
          enter(v.email, v.password);
        }}
      >
        <Input label={t('email')} name="email" type="email" required autoComplete="email" />
        <Input
          label={t('password')}
          name="password"
          type="password"
          required
          autoComplete="current-password"
        />
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="btn" disabled={busy}>
          {t('login')}
        </button>
      </form>
      <GoogleSignIn busy={busy} setBusy={setBusy} onError={setError} />
      <p>
        {t('noAccount')}{' '}
        <Link to="/signup" state={{ from }}>
          {t('signup')}
        </Link>
      </p>
      {isDemo && (
        <div className="demo">
          <h3>{t('demoLogin')}</h3>
          <button className="btn gold" disabled={seeding} onClick={() => run(loadDemo)}>
            {t('demoLoad')}
          </button>
          {DEMO_USERS.map((u) => (
            <button
              key={u.email}
              className="btn ghost"
              disabled={seeding || busy}
              onClick={() => enter(u.email, DEMO_PASSWORD)}
            >
              {u.name}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
