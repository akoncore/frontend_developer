// Демо режимі: деректер тек осы браузерде. Қауіпсіздік ережелері Firebase режимінде ғана серверде орындалады.
const KEY = 'toiplanner.db';
const mem = new Map();
const storage =
  typeof localStorage === 'undefined'
    ? {
        getItem: (k) => mem.get(k) ?? null,
        setItem: (k, v) => mem.set(k, v),
        removeItem: (k) => mem.delete(k),
      }
    : localStorage;

const read = () => {
  try {
    return JSON.parse(storage.getItem(KEY)) || {};
  } catch {
    return {};
  }
};
const write = (data) => storage.setItem(KEY, JSON.stringify(data));
const withId = (path, v) => (v ? { ...v, id: path.split('/').pop() } : null);

function patch(target, changes) {
  const out = structuredClone(target);
  for (const [key, value] of Object.entries(changes)) {
    const parts = key.split('.');
    const last = parts.pop();
    let node = out;
    for (const p of parts) node = node[p] ??= {};
    if (value === undefined) delete node[last];
    else node[last] = value;
  }
  return out;
}

const ops = (data) => ({
  get: async (path) => withId(path, data[path]),
  set: (path, value) => {
    data[path] = structuredClone(value);
  },
  update: (path, changes) => {
    if (!data[path]) throw new Error('not_found');
    data[path] = patch(data[path], changes);
  },
  delete: (path) => {
    delete data[path];
  },
});

let queue = Promise.resolve();
const tx = (fn) => {
  const run = queue.then(async () => {
    const data = read();
    const result = await fn(ops(data));
    write(data);
    return result;
  });
  queue = run.catch(() => {});
  return run;
};

export const localDb = {
  newId: () => crypto.randomUUID().replace(/-/g, ''),
  get: async (path) => withId(path, read()[path]),
  list: async (col, filters = []) => {
    const depth = col.split('/').length + 1;
    return Object.entries(read())
      .filter(([k]) => k.startsWith(`${col}/`) && k.split('/').length === depth)
      .map(([k, v]) => withId(k, v))
      .filter((d) =>
        filters.every(([f, op, v]) => (op === 'array-contains' ? d[f]?.includes(v) : d[f] === v)),
      );
  },
  set: (path, value) => tx((t) => t.set(path, value)),
  update: (path, changes) => tx((t) => t.update(path, changes)),
  remove: (path) => tx((t) => t.delete(path)),
  tx,
  reset: () => storage.removeItem(KEY),
};
