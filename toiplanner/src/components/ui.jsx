import { useI18n } from '../context/I18nContext.jsx';
import { useOnline } from '../hooks/useOnline.js';
import Offline from '../pages/Offline.jsx';

export const Loader = () => {
  const { t } = useI18n();
  return (
    <div className="state">
      <span className="spinner" />
      {t('loading')}
    </div>
  );
};
export const Empty = ({ children }) => {
  const { t } = useI18n();
  return <div className="state">{children || t('empty')}</div>;
};
export function ErrorBox({ error, retry }) {
  const { t, te } = useI18n();
  const online = useOnline();
  if (!online || error.message === 'network') return <Offline retry={retry} />;
  return (
    <div className="state bad" role="alert">
      {te(error.code || error.message)}
      {retry && (
        <button className="btn ghost" onClick={retry}>
          {t('retry')}
        </button>
      )}
    </div>
  );
}
export function Async({ state, children }) {
  if (state.error) return <ErrorBox error={state.error} retry={state.reload} />;
  if (state.data === null) return <Loader />;
  return children(state.data);
}
export const Field = ({ label, error, children }) => (
  <label className="field">
    <span>{label}</span>
    {children}
    {error && <small className="error">{error}</small>}
  </label>
);
export function Input({ label, error, ...props }) {
  return (
    <Field label={label} error={error}>
      <input {...props} aria-invalid={Boolean(error)} />
    </Field>
  );
}
export function Select({ label, options, ...props }) {
  return (
    <Field label={label}>
      <select {...props}>
        {options.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
    </Field>
  );
}
export const Badge = ({ tone, children }) => (
  <span className={`badge ${tone || ''}`}>{children}</span>
);
export const Stat = ({ label, value, children }) => (
  <div className="card stat">
    <span>{label}</span>
    <strong>{value}</strong>
    {children}
  </div>
);
export const formValues = (e) => {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget));
};
