import { beforeEach, describe, expect, it } from 'vitest';
import { balance, buildReportLines, estimate, reportTotals } from '../src/domain/money.js';
import { isPassword, isPhone } from '../src/domain/validation.js';
import { localDb } from '../src/services/db/localAdapter.js';
import { projectService } from '../src/services/projects.js';
import { bookingService } from '../src/services/bookings.js';
import { findRestaurant, queryRestaurants } from '../shared/catalog.js';

const projects = projectService(localDb);
const bookings = bookingService(localDb, projects);
const client = { uid: 'c', name: 'Client' };
const fam = { uid: 'f', name: 'Family' };
const staff = { uid: 's', name: 'Staff' };
const date = '2099-06-01';
const info = {
  title: 'Той',
  type: 'wedding',
  city: 'Алматы',
  date,
  time: '18:00',
  guests: 100,
  budget: 3000000,
};
const order = (projectId) => ({
  projectId,
  restaurant: findRestaurant('r1'),
  hallId: 'h1',
  date,
  session: 'evening',
  guests: 50,
  menuId: 'm1',
  serviceIds: [],
});
let pid;
beforeEach(async () => {
  localDb.reset();
  await localDb.set('staff/s', { restaurantIds: ['r1'] });
  pid = await projects.create(client, info);
});

describe('қаржы', () => {
  it('калькулятор', () =>
    expect(
      estimate({
        guests: 100,
        pricePerGuest: 15000,
        hallFee: 100000,
        services: [{ price: 50000 }],
        servicePct: 10,
        discount: 20000,
      }).total,
    ).toBe(1780000));
  it('даулы талап қарызға қосылмайды', () => {
    const lines = buildReportLines({
      terms: { guests: 100, pricePerGuest: 10000, menuName: 'A', services: [] },
      actualGuests: 50,
      claims: [
        { id: '1', item: 'x', amount: 5000, status: 'disputed' },
        { id: '2', item: 'y', amount: 7000, status: 'accepted' },
      ],
    });
    const t = reportTotals(lines, [
      { id: 'a', type: 'deposit', amount: 100000, status: 'confirmed' },
      { id: 'b', type: 'final', amount: 999, status: 'pending' },
    ]);
    expect(t).toMatchObject({
      total: 907000,
      disputed: 5000,
      paid: 100000,
      due: 807000,
      state: 'partial',
    });
  });
  it('артық төлем қарыз емес, қайтарым ескеріледі', () => {
    const paid = { id: 'a', type: 'final', amount: 1500, status: 'confirmed' };
    expect(balance(1000, [paid, paid])).toMatchObject({ due: 0, overpaid: 500, state: 'overpaid' });
    expect(
      balance(1000, [paid, { id: 'r', type: 'refund', amount: 500, status: 'confirmed' }]),
    ).toMatchObject({ overpaid: 0, due: 0 });
  });
});

describe('брондау', () => {
  it('бір зал бір уақытқа екі рет брондалмайды (қатар сұраулар)', async () => {
    const r = await Promise.allSettled([
      bookings.request(client, order(pid)),
      bookings.request(client, order(pid)),
    ]);
    expect(r.map((x) => x.status).sort()).toEqual(['fulfilled', 'rejected']);
  });
  it('қабылданбаса уақыт босайды; сыйымдылық тексеріледі', async () => {
    const bid = await bookings.request(client, order(pid));
    await bookings.move(bid, staff, 'rejected');
    await expect(bookings.request(client, order(pid))).resolves.toBeTruthy();
    await expect(
      bookings.request(client, { ...order(pid), session: 'day', guests: 100000 }),
    ).rejects.toThrow('capacity');
  });
  it('толық жол: растау → есеп → түзету → жаңа нұсқа → төлем → жабу', async () => {
    const bid = await bookings.request(client, order(pid));
    await expect(bookings.move(bid, client, 'confirmed')).rejects.toThrow('denied');
    await bookings.move(bid, staff, 'confirmed');
    const input = { actualGuests: 50, tables: 5 };
    await bookings.createReport(bid, staff, input);
    await bookings.sendReport(bid, staff, 1);
    let d = await bookings.details(bid, client);
    await bookings.requestCorrection(bid, client, d.reports[0], 'menu', 'Санын тексеріңіз');
    await bookings.createReport(bid, staff, { ...input, deduction: 1000 });
    expect((await bookings.details(bid, client)).reports.map((r) => r.version)).toEqual([1]);
    await bookings.sendReport(bid, staff, 2);
    await bookings.approveReport(bid, client, 2);
    await expect(bookings.closeReport(bid, staff, 2)).rejects.toThrow('unsettled');
    d = await bookings.details(bid, client);
    const amount = reportTotals(d.reports[0].lines, d.payments).due;
    const p = { requestKey: 'k', amount, type: 'final', method: 'demo' };
    await bookings.pay(bid, client, p);
    await bookings.pay(bid, client, p);
    expect((await bookings.details(bid, client)).payments).toHaveLength(1);
    await bookings.verifyPayment(bid, staff, 'k', true);
    await bookings.closeReport(bid, staff, 2);
    expect((await bookings.details(bid, client)).reports.map((r) => r.status)).toEqual([
      'closed',
      'correction',
    ]);
  });
});

describe('рұқсаттар', () => {
  it('шақыру → шектеулі қолжетімділік → тоқтату', async () => {
    await expect(projects.load(pid, fam)).rejects.toThrow('denied');
    const token = await projects.invite(pid, client, {
      contact: 'f@x.kz',
      role: 'assistant',
      perms: [],
    });
    await projects.accept(token, fam);
    await expect(projects.accept(token, { uid: 'z', name: 'z' })).rejects.toThrow('invite_invalid');
    await expect(projects.finance(pid, fam)).rejects.toThrow('denied');
    await expect(projects.items(pid, fam, 'expenses')).rejects.toThrow('denied');
    const bid = await bookings.request(client, order(pid));
    const d = await bookings.details(bid, fam);
    expect(d.terms).toBeNull();
    expect(d.reports).toEqual([]);
    await expect(
      bookings.pay(bid, fam, { requestKey: 'x', amount: 1, type: 'final' }),
    ).rejects.toThrow('denied');
    await expect(projects.saveItem(pid, fam, 'guests', { name: 'Қонақ' })).resolves.toBeTruthy();
    await projects.setMember(pid, client, 'f', null);
    await expect(projects.load(pid, fam)).rejects.toThrow('denied');
  });
  it('мерзімі өткен/қайтарылған шақыру жарамсыз', async () => {
    const token = await projects.invite(pid, client, { contact: 'f', role: 'observer', perms: [] });
    await projects.revokeInvite(token, client);
    await expect(projects.accept(token, fam)).rejects.toThrow('invite_invalid');
  });
  it('толы үстелге отырғызбайды', async () => {
    const t = await projects.saveItem(pid, client, 'tables', { name: '1', capacity: 1 });
    await projects.saveItem(pid, client, 'guests', { name: 'A', tableId: t });
    await expect(
      projects.saveItem(pid, client, 'guests', { name: 'B', tableId: t }),
    ).rejects.toThrow('table_full');
  });
});

describe('каталог және формалар', () => {
  it('іздеу, сүзгі, сұрыптау, беттеу', () => {
    const r = queryRestaurants({
      city: 'Алматы',
      parking: '1',
      sort: 'price_asc',
      size: '5',
      page: '2',
    });
    expect(r.items.length).toBeLessThanOrEqual(5);
    expect(r.items.every((x) => x.city === 'Алматы' && x.parking)).toBe(true);
    expect(queryRestaurants({}).total).toBe(120);
  });
  it('құпиясөз бен телефон', () => {
    expect(isPassword('abcdefgh')).toBe(false);
    expect(isPassword('Demo1234!')).toBe(true);
    expect(isPhone('+7 701 123 45 67')).toBe(true);
  });
});
