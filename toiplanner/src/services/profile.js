export function profileService(db) {
  return {
    get: async (uid) => (await db.get(`users/${uid}`)) || { favorites: [], phone: '', city: '' },
    save: async (uid, data) => {
      const { id, ...v } = data;
      await db.set(`users/${uid}`, v);
    },
  };
}
