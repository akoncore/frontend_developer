import { createContext, useCallback, useContext, useState } from 'react';
import { useI18n } from './I18nContext.jsx';
const Ctx = createContext(null);
export function ToastProvider({ children }) {
  const [msg, setMsg] = useState(null);
  const { t, te } = useI18n();
  const show = useCallback((key, error = false) => {
    const id = Date.now();
    setMsg({ key, error, id });
    setTimeout(() => setMsg((m) => (m?.id === id ? null : m)), 4000);
  }, []);
  return (
    <Ctx.Provider value={show}>
      {children}
      {msg && (
        <div role="status" className={`toast ${msg.error ? 'bad' : ''}`}>
          {msg.error ? te(msg.key) : t(msg.key)}
        </div>
      )}
    </Ctx.Provider>
  );
}
export const useToast = () => useContext(Ctx);
