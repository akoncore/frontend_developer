import { useState } from 'react';
import GoogleSignIn from '../components/GoogleSignIn.jsx';
import { Navigate, useLocation } from 'react-router-dom';
import { Input, formValues } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { isEmail, isPassword } from '../domain/validation.js';
export default function Signup() {
  const { t, te } = useI18n();
  const { user, signup } = useAuth();
  const from = useLocation().state?.from || '/dashboard';
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to={from} replace />;
  const submit = async (e) => {
    const v = formValues(e);
    const bad = {
      name: !v.name.trim() && te('required'),
      email: !isEmail(v.email) && te('email'),
      password: !isPassword(v.password) && te('password'),
      password2: v.password !== v.password2 && te('match'),
    };
    setErrors(bad);
    if (Object.values(bad).some(Boolean)) return;
    setBusy(true);
    try {
      await signup(v.email, v.password, v.name.trim());
    } catch (x) {
      setErrors({ form: te(x.code || x.message) });
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="card narrow">
      <h1>{t('signup')}</h1>
      <form onSubmit={submit} noValidate>
        <Input label={t('name')} name="name" error={errors.name} />
        <Input label={t('email')} name="email" type="email" error={errors.email} />
        <Input label={t('password')} name="password" type="password" error={errors.password} />
        <small className="muted">{t('passRule')}</small>
        <Input label={t('password2')} name="password2" type="password" error={errors.password2} />
        {errors.form && (
          <p className="error" role="alert">
            {errors.form}
          </p>
        )}
        <button className="btn" disabled={busy}>
          {t('signup')}
        </button>
      </form>
      <GoogleSignIn busy={busy} setBusy={setBusy} onError={(form) => setErrors({ form })} />
    </section>
  );
}
