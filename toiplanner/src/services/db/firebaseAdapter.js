import {
  arrayUnion,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';

export function firebaseDb(fs) {
  const snap = (s) => (s.exists() ? { ...s.data(), id: s.id } : null);
  const clean = ({ id, ...v }) => JSON.parse(JSON.stringify(v));
  const changes = (c) =>
    Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v === undefined ? deleteField() : v]));
  return {
    union: (v) => arrayUnion(v),
    newId: () => doc(collection(fs, '_')).id,
    get: async (path) => snap(await getDoc(doc(fs, path))),
    list: async (col, filters = []) =>
      (await getDocs(query(collection(fs, col), ...filters.map((f) => where(...f))))).docs.map(
        snap,
      ),
    set: (path, value) => setDoc(doc(fs, path), clean(value)),
    update: (path, c) => updateDoc(doc(fs, path), changes(c)),
    remove: (path) => deleteDoc(doc(fs, path)),
    tx: (fn) =>
      runTransaction(fs, (t) =>
        fn({
          get: async (path) => snap(await t.get(doc(fs, path))),
          set: (path, value) => t.set(doc(fs, path), clean(value)),
          update: (path, c) => t.update(doc(fs, path), changes(c)),
          delete: (path) => t.delete(doc(fs, path)),
        }),
      ),
  };
}
