import { HOLD_MS, bookingStatus, canMove, isSlotFree, slotId } from '../domain/booking.js';
import { buildReportLines, estimate, reportTotals, toTenge } from '../domain/money.js';
import { can } from '../domain/permissions.js';

const DENIED = () => new Error('denied');

export function bookingService(db, projects) {
  async function context(bid, user) {
    const booking = await db.get(`bookings/${bid}`);
    if (!booking) throw new Error('not_found');
    const staffDoc = await db.get(`staff/${user.uid}`);
    const staff = Boolean(staffDoc?.restaurantIds?.includes(booking.restaurantId));
    const project = staff ? null : await db.get(`projects/${booking.projectId}`);
    if (!staff && !can(project, user.uid, 'view')) throw DENIED();
    const allow = (perm) => staff || can(project, user.uid, perm);
    return { booking, staff, project, allow, owner: booking.ownerId === user.uid };
  }
  const sub = (bid, name) => db.list(`bookings/${bid}/${name}`);

  return {
    context,
    staffRestaurants: async (user) => (await db.get(`staff/${user.uid}`))?.restaurantIds || [],
    forProject: (pid) => db.list('bookings', [['projectId', '==', pid]]),
    async forStaff(user) {
      const ids = (await db.get(`staff/${user.uid}`))?.restaurantIds || [];
      return (
        await Promise.all(ids.map((id) => db.list('bookings', [['restaurantId', '==', id]])))
      ).flat();
    },
    slot: (rid, hall, date, session) => db.get(`slots/${slotId(rid, hall, date, session)}`),

    async request(
      user,
      { projectId, restaurant, hallId, date, session, guests, menuId, serviceIds },
    ) {
      const project = await projects.load(projectId, user);
      if (project.ownerId !== user.uid) throw DENIED();
      const hall = restaurant.halls.find((h) => h.id === hallId);
      const menu = restaurant.menus.find((m) => m.id === menuId);
      const count = toTenge(guests);
      if (!hall || !menu || !date || date < new Date().toISOString().slice(0, 10))
        throw new Error('invalid');
      if (count < 1 || count > hall.capacity) throw new Error('capacity');
      const services = restaurant.services.filter((s) => serviceIds.includes(s.id));
      const terms = {
        projectId,
        restaurantId: restaurant.id,
        guests: count,
        menuName: menu.name,
        pricePerGuest: menu.price,
        hallFee: hall.fee,
        services,
        included: restaurant.included,
        servicePct: restaurant.servicePct,
        depositPct: restaurant.depositPct,
        cancelPolicy: restaurant.cancelPolicy,
      };
      terms.total = estimate({
        guests: count,
        pricePerGuest: menu.price,
        hallFee: hall.fee,
        services,
        servicePct: restaurant.servicePct,
      }).total;
      const id = db.newId();
      const key = slotId(restaurant.id, hallId, date, session);
      const holdUntil = Date.now() + HOLD_MS;
      await db.tx(async (t) => {
        if (!isSlotFree(await t.get(`slots/${key}`))) throw new Error('slot_taken');
        t.set(`slots/${key}`, {
          bookingId: id,
          restaurantId: restaurant.id,
          status: 'held',
          holdUntil,
        });
        t.set(`bookings/${id}`, {
          projectId,
          ownerId: user.uid,
          clientName: user.name,
          projectTitle: project.title,
          restaurantId: restaurant.id,
          restaurantName: restaurant.name,
          hallId,
          hallName: hall.name,
          date,
          session,
          guests: count,
          status: 'sent',
          holdUntil,
          slotKey: key,
          createdAt: Date.now(),
        });
      });
      await db.set(`bookings/${id}/private/terms`, terms);
      await projects.log(projectId, user, 'booking.request', '', restaurant.name);
      return id;
    },

    async move(bid, user, to) {
      const { booking, staff, owner } = await context(bid, user);
      const from = bookingStatus(booking);
      const clientMove =
        owner && (to === 'cancelled' || (to === 'confirmed' && from === 'changes'));
      const staffMove =
        staff &&
        ['review', 'rejected', 'completed', 'cancelled']
          .concat(from === 'changes' ? [] : ['confirmed'])
          .includes(to);
      if (!clientMove && !staffMove) throw DENIED();
      if (!canMove(from, to)) throw new Error('bad_status');
      if (to === 'confirmed' && from === 'changes') {
        const terms = await db.get(`bookings/${bid}/private/terms`);
        const { pricePerGuest } = terms.proposal;
        const total = estimate({ ...terms, pricePerGuest }).total;
        await db.update(`bookings/${bid}/private/terms`, { pricePerGuest, total });
      }
      await db.tx(async (t) => {
        const slot = await t.get(`slots/${booking.slotKey}`);
        if (slot && slot.bookingId !== bid && to === 'confirmed') throw new Error('slot_taken');
        if (to === 'confirmed')
          t.set(`slots/${booking.slotKey}`, {
            bookingId: bid,
            restaurantId: booking.restaurantId,
            status: 'booked',
            holdUntil: booking.holdUntil,
          });
        if (['rejected', 'cancelled'].includes(to) && slot?.bookingId === bid)
          t.delete(`slots/${booking.slotKey}`);
        t.update(`bookings/${bid}`, { status: to });
      });
    },
    async propose(bid, user, pricePerGuest, note) {
      const { booking, staff } = await context(bid, user);
      if (!staff || !canMove(bookingStatus(booking), 'changes')) throw DENIED();
      await db.update(`bookings/${bid}/private/terms`, {
        proposal: { pricePerGuest: toTenge(pricePerGuest), note },
      });
      await db.update(`bookings/${bid}`, { status: 'changes' });
    },
    async setStage(bid, user, hallReady) {
      const { staff } = await context(bid, user);
      if (!staff) throw DENIED();
      await db.update(`bookings/${bid}`, { hallReady });
    },

    async details(bid, user) {
      const ctx = await context(bid, user);
      const money = ctx.allow('budget.view');
      const seeReport = ctx.allow('report.view');
      const [terms, payments, extras, claims, reports, comments] = await Promise.all([
        money || seeReport ? db.get(`bookings/${bid}/private/terms`) : null,
        ctx.allow('payments.view') || seeReport ? sub(bid, 'payments') : [],
        money || seeReport ? sub(bid, 'extras') : [],
        money || seeReport ? sub(bid, 'claims') : [],
        seeReport
          ? db.list(`bookings/${bid}/reports`, ctx.staff ? [] : [['visible', '==', true]])
          : [],
        seeReport ? sub(bid, 'comments') : [],
      ]);
      reports.sort((a, b) => b.version - a.version);
      return { ...ctx, terms, payments, extras, claims, reports, comments };
    },

    async addExtra(bid, user, { title, qty, price }) {
      const { staff } = await context(bid, user);
      if (!staff || !title.trim() || toTenge(qty) < 1) throw DENIED();
      await db.set(`bookings/${bid}/extras/${db.newId()}`, {
        title,
        qty: toTenge(qty),
        price: toTenge(price),
        status: 'requested',
        requestedBy: user.name,
        at: Date.now(),
      });
    },
    async decideExtra(bid, user, id, approve) {
      const { allow, staff } = await context(bid, user);
      if (staff || !allow('extras.approve')) throw DENIED();
      await db.update(`bookings/${bid}/extras/${id}`, {
        status: approve ? 'approved' : 'declined',
        approvedBy: user.uid,
        approvedByName: user.name,
        approvedAt: Date.now(),
      });
    },
    async addClaim(bid, user, { item, description, amount }) {
      const { staff } = await context(bid, user);
      if (!staff || !item.trim() || !description.trim()) throw DENIED();
      await db.set(`bookings/${bid}/claims/${db.newId()}`, {
        item,
        description,
        amount: toTenge(amount),
        status: 'sent',
        by: user.name,
        at: Date.now(),
      });
    },
    async setClaim(bid, user, id, status) {
      const { staff, owner } = await context(bid, user);
      const ok = staff
        ? ['fixed', 'removed'].includes(status)
        : owner && ['accepted', 'disputed'].includes(status);
      if (!ok) throw DENIED();
      await db.update(`bookings/${bid}/claims/${id}`, { status });
    },

    // ——— Соңғы есеп: әр нұсқа бөлек құжат, жіберілген жолдар өзгермейді ———
    async createReport(bid, user, { actualGuests, tables, deduction, deductionTitle }) {
      const { booking, staff, terms, extras, claims, reports } = await this.details(bid, user);
      if (!staff || !['confirmed', 'completed'].includes(booking.status)) throw DENIED();
      const last = reports[0];
      if (last && ['approved', 'closed'].includes(last.status)) throw new Error('bad_status');
      const deductions = toTenge(deduction)
        ? [
            {
              id: 'main',
              title: deductionTitle || 'Мейрамхана қатесі үшін шегерім',
              amount: toTenge(deduction),
            },
          ]
        : [];
      const version = (last?.version || 0) + 1;
      await db.set(`bookings/${bid}/reports/v${version}`, {
        version,
        number: `TP-${bid.slice(0, 6).toUpperCase()}`,
        status: 'draft',
        visible: false,
        actualGuests: toTenge(actualGuests),
        tables: toTenge(tables),
        lines: buildReportLines({ terms, actualGuests, extras, claims, deductions }),
        manager: user.name,
        createdAt: Date.now(),
        corrections: [],
      });
    },
    async sendReport(bid, user, version) {
      const { staff } = await context(bid, user);
      if (!staff) throw DENIED();
      await db.update(`bookings/${bid}/reports/v${version}`, {
        status: 'sent',
        visible: true,
        sentAt: Date.now(),
      });
    },
    async requestCorrection(bid, user, report, lineId, text) {
      const { allow, staff } = await context(bid, user);
      if (
        staff ||
        !allow('report.approve') ||
        !text.trim() ||
        !['sent', 'correction'].includes(report.status)
      )
        throw DENIED();
      await db.update(`bookings/${bid}/reports/v${report.version}`, {
        status: 'correction',
        corrections: [...report.corrections, { lineId, text, by: user.name, at: Date.now() }],
      });
    },
    async approveReport(bid, user, version) {
      const { allow, staff, reports } = await this.details(bid, user);
      if (
        staff ||
        !allow('report.approve') ||
        reports[0]?.version !== version ||
        reports[0].status !== 'sent'
      )
        throw DENIED();
      await db.update(`bookings/${bid}/reports/v${version}`, {
        status: 'approved',
        approvedBy: user.name,
        approvedAt: Date.now(),
      });
    },
    async comment(bid, user, text) {
      const { allow } = await context(bid, user);
      if (!allow('report.comment') || !text.trim()) throw DENIED();
      await db.set(`bookings/${bid}/comments/${db.newId()}`, {
        text,
        by: user.name,
        uid: user.uid,
        at: Date.now(),
      });
    },
    async closeReport(bid, user, version) {
      const { staff, reports, payments } = await this.details(bid, user);
      const r = reports.find((x) => x.version === version);
      const t = r && reportTotals(r.lines, payments);
      if (!staff || r?.status !== 'approved') throw DENIED();
      if (t.due > 0 || t.overpaid > 0) throw new Error('unsettled');
      await db.update(`bookings/${bid}/reports/v${version}`, { status: 'closed' });
    },

    // requestKey бірдей болса, қайталанған сұрау жаңа төлем жасамайды.
    async pay(bid, user, { requestKey, amount, type, method }) {
      const { staff, allow } = await context(bid, user);
      if (type === 'refund' ? !staff : staff || !allow('payment.make')) throw DENIED();
      if (toTenge(amount) < 1) throw new Error('invalid');
      await db.tx(async (t) => {
        const path = `bookings/${bid}/payments/${requestKey}`;
        if (await t.get(path)) return;
        t.set(path, {
          amount: toTenge(amount),
          type,
          method,
          status: 'pending',
          payer: user.name,
          uid: user.uid,
          at: Date.now(),
        });
      });
    },
    async verifyPayment(bid, user, id, ok) {
      const { staff } = await context(bid, user);
      if (!staff) throw DENIED();
      await db.update(`bookings/${bid}/payments/${id}`, { status: ok ? 'confirmed' : 'rejected' });
    },
  };
}
