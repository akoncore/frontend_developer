import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const sdk = vi.hoisted(() => ({
  auth: {},
  popup: vi.fn(),
  observe: vi.fn(),
  logout: vi.fn(),
  parameters: vi.fn(),
}));
vi.mock('firebase/app', () => ({ initializeApp: vi.fn(() => ({})) }));
vi.mock('firebase/firestore', () => ({
  initializeFirestore: vi.fn(),
  persistentLocalCache: vi.fn(),
}));
vi.mock('../src/services/db/firebaseAdapter.js', () => ({ firebaseDb: vi.fn(() => ({})) }));
vi.mock('firebase/auth', () => ({
  getAuth: () => sdk.auth,
  GoogleAuthProvider: class {
    setCustomParameters = sdk.parameters;
  },
  signInWithPopup: sdk.popup,
  onAuthStateChanged: sdk.observe,
  signOut: sdk.logout,
  createUserWithEmailAndPassword: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  updateProfile: vi.fn(),
}));

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  vi.stubEnv('VITE_FIREBASE_API_KEY', 'test-key');
});
afterEach(() => vi.unstubAllEnvs());

describe('Firebase Google authentication', () => {
  it('maps Google identity to the existing app user without storing OAuth credentials', async () => {
    sdk.popup.mockResolvedValue({
      user: { uid: 'google-1', email: 'user@example.com', displayName: 'User' },
    });
    const { auth } = await import('../src/services/backend.js');
    await expect(auth.loginWithGoogle()).resolves.toEqual({
      uid: 'google-1',
      email: 'user@example.com',
      name: 'User',
    });
    expect(sdk.popup).toHaveBeenCalledWith(sdk.auth, expect.any(Object));
    expect(sdk.parameters).toHaveBeenCalledWith({ prompt: 'select_account' });
  });
  it('passes popup errors to the UI for retry', async () => {
    const error = Object.assign(new Error('blocked'), { code: 'auth/popup-blocked' });
    sdk.popup.mockRejectedValue(error);
    const { auth } = await import('../src/services/backend.js');
    await expect(auth.loginWithGoogle()).rejects.toBe(error);
  });
  it('restores sessions, observes sign-out and returns the listener cleanup', async () => {
    const cleanup = vi.fn();
    sdk.observe.mockImplementation((auth, cb) => {
      cb({ uid: 'google-1', email: 'user@example.com', displayName: null });
      cb(null);
      return cleanup;
    });
    const { auth } = await import('../src/services/backend.js');
    const listener = vi.fn();
    expect(auth.subscribe(listener)).toBe(cleanup);
    expect(listener).toHaveBeenNthCalledWith(1, {
      uid: 'google-1',
      email: 'user@example.com',
      name: 'user@example.com',
    });
    expect(listener).toHaveBeenNthCalledWith(2, null);
    await auth.logout();
    expect(sdk.logout).toHaveBeenCalledWith(sdk.auth);
  });
  it('keeps Google authentication unavailable in local demo mode', async () => {
    vi.stubEnv('VITE_FIREBASE_API_KEY', '');
    const { auth, isDemo } = await import('../src/services/backend.js');
    expect(isDemo).toBe(true);
    expect(auth.loginWithGoogle).toBeUndefined();
    expect(sdk.popup).not.toHaveBeenCalled();
  });
});
