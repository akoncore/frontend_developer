import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { auth } from '../services/app.js';
const Ctx = createContext(null);
export function AuthProvider({ children }) {
  const [state, setState] = useState({ user: null, loading: true });
  useEffect(() => auth.subscribe((user) => setState({ user, loading: false })), []);
  const value = useMemo(
    () => ({
      ...state,
      login: auth.login,
      loginWithGoogle: auth.loginWithGoogle,
      signup: auth.signup,
      logout: auth.logout,
    }),
    [state],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useAuth = () => useContext(Ctx);
