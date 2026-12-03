// Қонақтың уақытша баптаулары (тіл, таңдаулылар) — localStorage тек сервис қабатында.
export const prefs = {
  get(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(`toiplanner.${key}`)) ?? fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(`toiplanner.${key}`, JSON.stringify(value));
    } catch {
      /* private mode */
    }
  },
};
export function downloadText(name, text) {
  const url = URL.createObjectURL(new Blob(['﻿', text], { type: 'text/csv;charset=utf-8' }));
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  URL.revokeObjectURL(url);
}
