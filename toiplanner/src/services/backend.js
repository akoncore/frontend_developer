import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { initializeFirestore, persistentLocalCache } from 'firebase/firestore';
import { localDb } from './db/localAdapter.js';
import { firebaseDb } from './db/firebaseAdapter.js';
import { localAuth } from './db/localAuth.js';

const env = import.meta.env || {};
export const isDemo = !env.VITE_FIREBASE_API_KEY;

function connect() {
  if (isDemo) return { db: localDb, auth: localAuth };
  const app = initializeApp({
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    appId: env.VITE_FIREBASE_APP_ID,
  });
  const a = getAuth(app);
  const google = new GoogleAuthProvider();
  google.setCustomParameters({ prompt: 'select_account' });
  const user = (u) => (u ? { uid: u.uid, email: u.email, name: u.displayName || u.email } : null);
  return {
    db: firebaseDb(initializeFirestore(app, { localCache: persistentLocalCache() })),
    auth: {
      subscribe: (cb) => onAuthStateChanged(a, (u) => cb(user(u))),
      signup: async (email, password, name) => {
        const c = await createUserWithEmailAndPassword(a, email, password);
        await updateProfile(c.user, { displayName: name });
        return { ...user(c.user), name };
      },
      login: async (email, password) =>
        user((await signInWithEmailAndPassword(a, email, password)).user),
      loginWithGoogle: async () => user((await signInWithPopup(a, google)).user),
      logout: () => signOut(a),
    },
  };
}
export const { db, auth } = connect();
