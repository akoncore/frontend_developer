import { PERMS, ROLE_DEFAULTS, can } from '../domain/permissions.js';
import { STAGES } from '../domain/booking.js';
import { toTenge } from '../domain/money.js';
import { withTimeout } from '../domain/async.js';

const DENIED = () => new Error('denied');

export function projectService(db) {
  const pendingProjects = new Map();
  async function load(pid, user, perm = 'view') {
    const key = JSON.stringify([pid, user.uid]);
    if (!pendingProjects.has(key)) {
      const request = withTimeout(() => db.get(`projects/${pid}`)).finally(() =>
        pendingProjects.delete(key),
      );
      pendingProjects.set(key, request);
    }
    const project = await pendingProjects.get(key);
    if (!project || !can(project, user.uid, perm)) throw DENIED();
    return project;
  }
  const log = (pid, user, action, before = '', after = '', financial = false) =>
    db.set(`projects/${pid}/activity/${db.newId()}`, {
      by: user.uid,
      name: user.name,
      at: Date.now(),
      action,
      before: String(before),
      after: String(after),
      financial,
    });

  const collectionPerm = {
    guests: 'guests.edit',
    tables: 'tables.edit',
    tasks: 'tasks.manage',
    expenses: 'budget.add',
  };

  return {
    load,
    log,
    list: (user) => db.list('projects', [['memberIds', 'array-contains', user.uid]]),
    async summary(project, user) {
      // The dashboard already loaded this project; do not fetch it again per collection.
      if (!can(project, user.uid, 'view')) throw DENIED();
      const path = `projects/${project.id}`;
      const [guestList, tasks, expenses] = await Promise.all([
        db.list(`${path}/guests`),
        db.list(`${path}/tasks`),
        can(project, user.uid, 'budget.view') ? db.list(`${path}/expenses`) : [],
      ]);
      return { guestList, tasks, expenses };
    },
    async create(user, data) {
      const { budget, ...info } = data;
      const id = db.newId();
      await db.set(`projects/${id}`, {
        ...info,
        guests: toTenge(info.guests),
        ownerId: user.uid,
        ownerName: user.name,
        memberIds: [user.uid],
        members: {},
        createdAt: Date.now(),
      });
      await db.set(`projects/${id}/private/finance`, { budget: toTenge(budget) });
      for (const [order, stage] of STAGES.entries()) {
        await db.set(`projects/${id}/tasks/stage-${stage}`, {
          title: '',
          stage,
          order,
          required: true,
          status: 'todo',
          assignee: user.uid,
          due: info.date,
          note: '',
          needsApproval: false,
        });
      }
      await log(id, user, 'project.create', '', info.title);
      return id;
    },
    async update(pid, user, data) {
      const p = await load(pid, user);
      if (p.ownerId !== user.uid) throw DENIED();
      const { budget, ...info } = data;
      await db.update(`projects/${pid}`, { ...info, guests: toTenge(info.guests) });
      await db.set(`projects/${pid}/private/finance`, { budget: toTenge(budget) });
      await log(pid, user, 'project.update', p.title, info.title);
    },
    async remove(pid, user) {
      const p = await load(pid, user);
      if (p.ownerId !== user.uid) throw DENIED();
      const bookings = await db.list('bookings', [['projectId', '==', pid]]);
      if (bookings.some((b) => ['sent', 'review', 'changes', 'confirmed'].includes(b.status)))
        throw new Error('has_bookings');
      await db.remove(`projects/${pid}`);
    },
    async finance(pid, user) {
      await load(pid, user, 'budget.view');
      return db.get(`projects/${pid}/private/finance`);
    },
    async items(pid, user, name) {
      await load(pid, user, name === 'expenses' ? 'budget.view' : 'view');
      return db.list(`projects/${pid}/${name}`);
    },
    async activity(pid, user) {
      const p = await load(pid, user);
      const rows = await db.list(
        `projects/${pid}/activity`,
        can(p, user.uid, 'budget.view') ? [] : [['financial', '==', false]],
      );
      return rows.sort((a, b) => b.at - a.at).slice(0, 30);
    },
    async saveItem(pid, user, name, item) {
      const p = await load(pid, user);
      const id = item.id || db.newId();
      const old = item.id ? await db.get(`projects/${pid}/${name}/${id}`) : null;
      const ownTask =
        name === 'tasks' &&
        old?.assignee === user.uid &&
        Object.keys(item).every((k) => k === 'id' || k === 'status' || item[k] === old[k]);
      if (
        !can(p, user.uid, collectionPerm[name]) &&
        !ownTask &&
        !(name === 'guests' && can(p, user.uid, 'tables.edit') && old)
      )
        throw DENIED();
      if (name === 'guests') {
        if (!item.name?.trim() && !old) throw new Error('required');
        if (item.tableId) {
          const table = await db.get(`projects/${pid}/tables/${item.tableId}`);
          const seated = (await db.list(`projects/${pid}/guests`)).filter(
            (g) => g.tableId === item.tableId && g.id !== id,
          );
          if (!table || seated.length >= table.capacity) throw new Error('table_full');
        }
      }
      const { id: _drop, ...value } = { ...old, ...item };
      await db.set(`projects/${pid}/${name}/${id}`, value);
      const label = value.name || value.title || value.stage || '';
      await log(
        pid,
        user,
        `${name}.${old ? 'update' : 'create'}`,
        old ? old.status || old.rsvp || old.agreed || label : '',
        value.status || value.rsvp || value.agreed || label,
        name === 'expenses',
      );
      return id;
    },
    async removeItem(pid, user, name, item) {
      await load(pid, user, collectionPerm[name]);
      if (name === 'tables') {
        const seated = (await db.list(`projects/${pid}/guests`)).filter(
          (g) => g.tableId === item.id,
        );
        if (seated.length) throw new Error('table_busy');
      }
      await db.remove(`projects/${pid}/${name}/${item.id}`);
      await log(
        pid,
        user,
        `${name}.delete`,
        item.name || item.title || '',
        '',
        name === 'expenses',
      );
    },

    // ——— Отбасы ———
    async invite(pid, user, { contact, role, perms }) {
      const p = await load(pid, user);
      if (p.ownerId !== user.uid) throw DENIED();
      const token = db.newId();
      const clean = [...new Set([...(ROLE_DEFAULTS[role] || []), ...perms])].filter((x) =>
        PERMS.includes(x),
      );
      await db.set(`invites/${token}`, {
        projectId: pid,
        projectTitle: p.title,
        ownerId: user.uid,
        contact,
        role,
        perms: clean,
        status: 'sent',
        expiresAt: Date.now() + 7 * 86400000,
      });
      await log(pid, user, 'family.invite', '', contact);
      return token;
    },
    invites: (pid, user) =>
      db.list('invites', [
        ['projectId', '==', pid],
        ['ownerId', '==', user.uid],
      ]),
    getInvite: (token) => db.get(`invites/${token}`),
    async revokeInvite(token, user) {
      const inv = await db.get(`invites/${token}`);
      if (inv?.ownerId !== user.uid) throw DENIED();
      await db.update(`invites/${token}`, { status: 'revoked' });
    },
    async accept(token, user) {
      return db.tx(async (t) => {
        const inv = await t.get(`invites/${token}`);
        if (!inv || inv.status !== 'sent' || inv.expiresAt < Date.now())
          throw new Error('invite_invalid');
        if (inv.ownerId === user.uid) throw new Error('invite_own');
        // Қабылдаушы жобаны әлі оқи алмайды, сондықтан тізімге серверлік arrayUnion эквиваленті керек.
        const ids = db.union
          ? db.union(user.uid)
          : [...(await t.get(`projects/${inv.projectId}`)).memberIds, user.uid];
        t.update(`projects/${inv.projectId}`, {
          memberIds: ids,
          [`members.${user.uid}`]: { role: inv.role, perms: inv.perms, name: user.name },
          lastInvite: token,
        });
        t.update(`invites/${token}`, { status: 'accepted', acceptedBy: user.uid });
        return inv.projectId;
      });
    },
    async setMember(pid, user, uid, member) {
      const p = await load(pid, user);
      if (p.ownerId !== user.uid || uid === user.uid) throw DENIED();
      await db.update(
        `projects/${pid}`,
        member
          ? { [`members.${uid}`]: member }
          : { [`members.${uid}`]: undefined, memberIds: p.memberIds.filter((x) => x !== uid) },
      );
      await log(
        pid,
        user,
        member ? 'family.perms' : 'family.remove',
        p.members[uid]?.perms.join(', '),
        member ? member.perms.join(', ') : '',
      );
    },
  };
}
