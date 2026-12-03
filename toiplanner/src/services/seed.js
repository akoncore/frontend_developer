import { findRestaurant } from '../../shared/catalog.js';

export const DEMO_PASSWORD = 'Demo1234!';
export const DEMO_USERS = [
  { email: 'client@demo.kz', name: 'Айгерім (клиент)' },
  { email: 'family@demo.kz', name: 'Нұрлан (отбасы)' },
  { email: 'owner@demo.kz', name: 'Серік (мейрамхана)' },
];

// Тек демо режимі: толық толтырылған мысал жоба.
export async function seedDemo({ db, auth, projects, bookings }) {
  if (await db.get('meta/seeded')) return;
  const users = [];
  for (const u of DEMO_USERS) users.push(await auth.signup(u.email, DEMO_PASSWORD, u.name));
  const [client, family, owner] = users;
  await db.set(`staff/${owner.uid}`, { restaurantIds: ['r1', 'r4'] });
  const future = new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10);
  const pid = await projects.create(client, {
    title: 'Айгерім мен Дәуреннің тойы',
    type: 'wedding',
    city: 'Алматы',
    date: future,
    time: '18:00',
    guests: 150,
    budget: 4500000,
    wishes: 'Ұлттық нақыштағы безендіру',
  });
  await projects.accept(
    await projects.invite(pid, client, {
      contact: family.email,
      role: 'organizer',
      perms: ['report.view', 'report.comment', 'budget.view'],
    }),
    family,
  );
  const t1 = await projects.saveItem(pid, client, 'tables', { name: '1', capacity: 10 });
  await projects.saveItem(pid, client, 'tables', { name: '2', capacity: 8 });
  for (const [i, name] of [
    'Асқар Серіков',
    'Дана Ахметова',
    'Ержан Болатов',
    'Мадина Оразова',
    'Тимур Жақсылық',
    'Әлия Нұрланқызы',
  ].entries()) {
    await projects.saveItem(pid, client, 'guests', {
      name,
      phone: '',
      side: ['bride', 'groom', 'other'][i % 3],
      age: i === 5 ? 'child' : 'adult',
      invite: 'sent',
      rsvp: ['yes', 'yes', 'wait', 'no'][i % 4],
      diet: '',
      tableId: i < 3 ? t1 : '',
      arrived: false,
    });
  }
  await projects.saveItem(pid, client, 'tasks', {
    title: 'Қонақтардың санын нақтылау',
    required: true,
    status: 'doing',
    assignee: family.uid,
    due: future,
    order: 20,
  });
  await projects.saveItem(pid, client, 'tasks', {
    title: 'Фотограф таңдау',
    required: false,
    status: 'todo',
    assignee: family.uid,
    due: future,
    order: 21,
  });
  await projects.saveItem(pid, client, 'expenses', {
    title: 'Көйлек',
    category: 'clothes',
    planned: 300000,
    agreed: 280000,
    paid: 100000,
    payer: 'Айгерім',
    due: future,
    note: '',
  });
  const bid = await bookings.request(client, {
    projectId: pid,
    restaurant: findRestaurant('r1'),
    hallId: 'h1',
    date: future,
    session: 'evening',
    guests: 80,
    menuId: 'm1',
    serviceIds: ['photo'],
  });
  await bookings.move(bid, owner, 'confirmed');
  await bookings.pay(bid, client, {
    requestKey: 'seed-deposit',
    amount: 300000,
    type: 'deposit',
    method: 'Kaspi (демо)',
  });
  await bookings.verifyPayment(bid, owner, 'seed-deposit', true);
  await bookings.addExtra(bid, owner, { title: 'Қосымша сусындар', qty: 20, price: 1500 });
  const [extra] = await db.list(`bookings/${bid}/extras`);
  await bookings.decideExtra(bid, client, extra.id, true);
  await bookings.addClaim(bid, owner, {
    item: 'Хрусталь ваза',
    description: 'Той кезінде сынды (демо)',
    amount: 45000,
  });
  const [claim] = await db.list(`bookings/${bid}/claims`);
  await bookings.setClaim(bid, client, claim.id, 'disputed');
  await bookings.createReport(bid, owner, {
    actualGuests: 78,
    tables: 8,
    deduction: 30000,
    deductionTitle: 'Ыстық тағам кешіккені үшін шегерім',
  });
  await bookings.sendReport(bid, owner, 1);
  await auth.logout();
  await db.set('meta/seeded', { at: Date.now() });
}
