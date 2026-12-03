// Тек демо режиміне арналған. Нақты авторизация — Firebase Authentication.
import { localDb } from './localAdapter.js';
const KEY = 'toiplanner.session';
const listeners = new Set();
const current = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
};
const emit = (u) => {
  if (u) localStorage.setItem(KEY, JSON.stringify(u));
  else localStorage.removeItem(KEY);
  listeners.forEach((l) => l(u));
};
const hash = async (s) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
const fail = (code) => {
  throw Object.assign(new Error(code), { code });
};

export const localAuth = {
  subscribe: (cb) => {
    listeners.add(cb);
    cb(current());
    return () => listeners.delete(cb);
  },
  signup: async (email, password, name) => {
    const key = `accounts/${email.toLowerCase()}`;
    if (await localDb.get(key)) fail('auth/email-already-in-use');
    const uid = localDb.newId();
    await localDb.set(key, { uid, name, hash: await hash(password) });
    const user = { uid, email, name };
    emit(user);
    return user;
  },
  login: async (email, password) => {
    const acc = await localDb.get(`accounts/${email.toLowerCase()}`);
    if (!acc || acc.hash !== (await hash(password))) fail('auth/invalid-credential');
    const user = { uid: acc.uid, email, name: acc.name };
    emit(user);
    return user;
  },
  logout: async () => emit(null),
};
