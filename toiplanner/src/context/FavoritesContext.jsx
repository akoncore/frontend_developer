import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { profiles } from '../services/app.js';
import { prefs } from '../services/prefs.js';
import { useAuth } from './AuthContext.jsx';
const Ctx = createContext(null);
// Қонақ — браузерде; тіркелген қолданушы — өз профилінде. Кіргенде екеуі біріктіріледі.
export function FavoritesProvider({ children }) {
  const { user } = useAuth();
  const [favorites, setFavorites] = useState(() => prefs.get('favorites', []));
  const [compare, setCompare] = useState(() => prefs.get('compare', []));
  useEffect(() => {
    let live = true;
    if (!user) {
      setFavorites(prefs.get('favorites', []));
      return undefined;
    }
    (async () => {
      const p = await profiles.get(user.uid);
      const guest = prefs.get('favorites', []);
      const merged = [...new Set([...p.favorites, ...guest])];
      if (guest.length) {
        await profiles.save(user.uid, { ...p, favorites: merged });
        prefs.set('favorites', []);
      }
      if (live) setFavorites(merged);
    })().catch(() => {});
    return () => {
      live = false;
    };
  }, [user]);
  const toggle = useCallback(
    async (id) => {
      const next = favorites.includes(id) ? favorites.filter((x) => x !== id) : [...favorites, id];
      setFavorites(next);
      if (!user) return prefs.set('favorites', next);
      try {
        await profiles.save(user.uid, { ...(await profiles.get(user.uid)), favorites: next });
      } catch {
        setFavorites(favorites);
      }
      return undefined;
    },
    [favorites, user],
  );
  const toggleCompare = useCallback(
    (id) =>
      setCompare((c) => {
        const next = c.includes(id) ? c.filter((x) => x !== id) : [...c, id].slice(-3);
        prefs.set('compare', next);
        return next;
      }),
    [],
  );
  const value = useMemo(
    () => ({ favorites, toggle, compare, toggleCompare }),
    [favorites, toggle, compare, toggleCompare],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useFavorites = () => useContext(Ctx);
