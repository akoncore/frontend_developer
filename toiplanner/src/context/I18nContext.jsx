import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DICT } from '../i18n.js';
import { prefs } from '../services/prefs.js';
const Ctx = createContext(null);
export function I18nProvider({ children }) {
  const [lang, setLang] = useState(() => prefs.get('lang', 'kk'));
  useEffect(() => {
    prefs.set('lang', lang);
    document.documentElement.lang = lang;
  }, [lang]);
  const t = useCallback((key) => DICT[key]?.[lang === 'ru' ? 1 : 0] ?? key, [lang]);
  const te = useCallback((code) => t(DICT[`err.${code}`] ? `err.${code}` : 'err.unknown'), [t]);
  const value = useMemo(() => ({ lang, setLang, t, te }), [lang, t, te]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useI18n = () => useContext(Ctx);
