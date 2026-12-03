export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
export const isPassword = (v) =>
  v.length >= 8 && /\d/.test(v) && /[^A-Za-zА-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІі0-9\s]/.test(v);
export const isPhone = (v) => /^\+7\d{10}$/.test(v.replace(/[\s()-]/g, ''));
export const formatDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    : '—';

export function parseGuestsCsv(text) {
  return text
    .replace(/^﻿/, '')
    .split(/\r?\n/)
    .slice(1)
    .map((row) => {
      const [name, phone = '', side = 'other', age = 'adult'] = row
        .split(';')
        .map((x) => x.trim().replace(/^"|"$/g, ''));
      return {
        name,
        phone,
        side: ['bride', 'groom', 'other'].includes(side) ? side : 'other',
        age: age === 'child' ? 'child' : 'adult',
      };
    })
    .filter((g) => g.name);
}
const cell = (v) => {
  const s = String(v ?? '');
  return `"${(/^[=+\-@]/.test(s) && !/^\+\d+$/.test(s) ? `'${s}` : s).replace(/"/g, '""').replace(/;/g, ',')}"`;
};
export const guestsToCsv = (guests) =>
  [
    'name;phone;side;age',
    ...guests.map((g) => [g.name, g.phone, g.side, g.age].map(cell).join(';')),
  ].join('\n');
