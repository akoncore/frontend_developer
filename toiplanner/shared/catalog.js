// Демо каталог: сервер (api/) мен тесттер ортақ қолданатын деректер және сұраныс логикасы.
export const CITIES = {
  Алматы: ['Бостандық', 'Медеу', 'Алмалы', 'Әуезов'],
  Астана: ['Есіл', 'Алматы', 'Сарыарқа', 'Нұра'],
  Шымкент: ['Әл-Фараби', 'Абай', 'Тұран'],
  Қарағанды: ['Қазыбек би', 'Әлихан Бөкейхан'],
  Ақтөбе: ['Алматы', 'Астана'],
  Тараз: ['Орталық', 'Талас'],
};
export const CUISINES = ['kazakh', 'european', 'eastern', 'mixed'];
export const EVENT_TYPES = [
  'wedding',
  'uzatu',
  'kudalyk',
  'sundet',
  'tusaukeser',
  'jubilee',
  'other',
];
const NAMES = [
  'Алтын Орда',
  'Ақ Отау',
  'Шаңырақ',
  'Көктем',
  'Думан',
  'Сарай',
  'Ақжелкен',
  'Мереке',
  'Томирис',
  'Жібек Жолы',
  'Наурыз',
  'Қазына',
  'Арай',
  'Салтанат',
  'Бәйтерек',
  'Самал',
  'Ақбота',
  'Шуақ',
  'Жетісу',
  'Асыл',
];
const SERVICES = [
  { id: 'tamada', name: 'Тамада', price: 250000 },
  { id: 'photo', name: 'Фотограф', price: 150000 },
  { id: 'music', name: 'Музыканттар', price: 200000 },
  { id: 'dancers', name: 'Би тобы', price: 90000 },
  { id: 'decor', name: 'Безендіру', price: 180000 },
];

function build(i) {
  const cities = Object.keys(CITIES);
  const city = cities[i % cities.length];
  const price = 12000 + ((i * 37) % 29) * 1000;
  const capacity = 80 + ((i * 53) % 43) * 10;
  const halls = [
    { id: 'h1', name: 'Үлкен зал', capacity, seatsPerTable: 10, fee: ((i * 7) % 5) * 50000 },
  ];
  if (i % 3 === 0)
    halls.push({
      id: 'h2',
      name: 'Кіші зал',
      capacity: Math.round(capacity / 2),
      seatsPerTable: 8,
      fee: 40000,
    });
  const included = SERVICES.filter((_, k) => (i + k) % 6 === 0).map((s) => s.id);
  return {
    id: `r${i + 1}`,
    name: `${NAMES[i % NAMES.length]} ${Math.floor(i / NAMES.length) + 1}`,
    city,
    district: CITIES[city][(i * 5) % CITIES[city].length],
    address: `${city}, Демо көшесі, ${(i % 90) + 1}`,
    pricePerGuest: price,
    capacity,
    rating: Number((3.6 + ((i * 11) % 15) / 10).toFixed(1)),
    reviews: 5 + ((i * 13) % 140),
    cuisine: CUISINES[(i * 3) % CUISINES.length],
    parking: i % 4 !== 0,
    stage: i % 3 !== 1,
    sound: i % 5 !== 2,
    accessible: i % 2 === 0,
    eventTypes: EVENT_TYPES.filter((_, k) => k === 0 || (i + k) % 3 !== 0),
    servicePct: [0, 5, 10][i % 3],
    depositPct: [10, 20, 30][i % 3],
    cancelPolicy: 'Тойға 30 күн қалғанға дейін бас тартса, алдын ала төлем қайтарылады.',
    description: 'Демо мейрамхана. Баға, рейтинг және пікір саны ойдан алынған.',
    hue: (i * 47) % 360,
    halls,
    menus: [
      { id: 'm1', name: 'Стандарт', price },
      { id: 'm2', name: 'Премиум', price: price + 6000 },
      { id: 'kids', name: 'Балалар мәзірі', price: Math.round(price * 0.6) },
    ],
    included,
    services: SERVICES.filter((s) => !included.includes(s.id)),
    demo: true,
  };
}

export const RESTAURANTS = Array.from({ length: 120 }, (_, i) => build(i));
export const serviceName = (id) => SERVICES.find((s) => s.id === id)?.name || id;
export const SORTS = ['price_asc', 'price_desc', 'rating', 'capacity'];

export function queryRestaurants(params = {}) {
  const p = params;
  const num = (v) => (v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Number(v));
  const q = (p.q || '').trim().toLowerCase();
  const [min, max, guests, rating] = [
    num(p.minPrice),
    num(p.maxPrice),
    num(p.guests),
    num(p.rating),
  ];
  const maxTotal = num(p.maxTotal);
  const ids = p.ids ? String(p.ids).split(',') : null;
  const found = RESTAURANTS.filter(
    (r) =>
      (!ids || ids.includes(r.id)) &&
      (!q || `${r.name} ${r.city} ${r.district}`.toLowerCase().includes(q)) &&
      (!p.city || r.city === p.city) &&
      (!p.district || r.district === p.district) &&
      (!p.cuisine || r.cuisine === p.cuisine) &&
      (!p.eventType || r.eventTypes.includes(p.eventType)) &&
      (min === null || r.pricePerGuest >= min) &&
      (max === null || r.pricePerGuest <= max) &&
      (guests === null || r.capacity >= guests) &&
      (rating === null || r.rating >= rating) &&
      (maxTotal === null || guests === null || r.pricePerGuest * guests <= maxTotal) &&
      ['parking', 'stage', 'sound', 'accessible'].every((k) => p[k] !== '1' || r[k]) &&
      (p.tamada !== '1' || r.included.includes('tamada')),
  );
  const cmp =
    {
      price_asc: (a, b) => a.pricePerGuest - b.pricePerGuest,
      price_desc: (a, b) => b.pricePerGuest - a.pricePerGuest,
      rating: (a, b) => b.rating - a.rating,
      capacity: (a, b) => b.capacity - a.capacity,
    }[p.sort] || ((a, b) => b.rating - a.rating);
  found.sort(cmp);
  const size = Math.min(Math.max(num(p.size) || 12, 1), 48);
  const pages = Math.max(Math.ceil(found.length / size), 1);
  const page = Math.min(Math.max(num(p.page) || 1, 1), pages);
  const items = found
    .slice((page - 1) * size, page * size)
    .map(({ menus, services, halls, ...card }) => card);
  return { items, total: found.length, page, pages, size };
}

export const findRestaurant = (id) => RESTAURANTS.find((r) => r.id === id) || null;
