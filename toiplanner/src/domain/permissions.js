export const PERMS = [
  'guests.edit',
  'tables.edit',
  'tasks.manage',
  'budget.view',
  'budget.add',
  'payments.view',
  'report.view',
  'report.comment',
  'report.approve',
  'payment.make',
  'extras.approve',
];
export const ROLE_DEFAULTS = {
  observer: [],
  assistant: ['guests.edit'],
  organizer: ['guests.edit', 'tables.edit', 'tasks.manage'],
};

export function can(project, uid, perm) {
  if (!project || !uid) return false;
  if (project.ownerId === uid) return true;
  const m = project.members?.[uid];
  if (!m) return false;
  return perm === 'view' || m.perms.includes(perm);
}

export const inviteState = (inv, now = Date.now()) =>
  inv.status === 'sent' && inv.expiresAt < now ? 'expired' : inv.status;
