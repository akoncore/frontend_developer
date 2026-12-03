export const SESSIONS = ['day', 'evening'];
export const HOLD_MS = 72 * 3600 * 1000;
export const slotId = (restaurantId, hallId, date, session) =>
  `${restaurantId}_${hallId}_${date}_${session}`;
export const isSlotFree = (slot, now = Date.now()) =>
  !slot || (slot.status === 'held' && slot.holdUntil < now);
export const bookingStatus = (b, now = Date.now()) =>
  ['sent', 'review', 'changes'].includes(b.status) && b.holdUntil < now ? 'expired' : b.status;

const NEXT = {
  sent: ['review', 'changes', 'confirmed', 'rejected', 'cancelled'],
  review: ['changes', 'confirmed', 'rejected', 'cancelled'],
  changes: ['confirmed', 'cancelled', 'rejected'],
  confirmed: ['completed', 'cancelled'],
};
export const canMove = (from, to) => (NEXT[from] || []).includes(to);

export const STAGES = [
  'booked',
  'menu',
  'guests',
  'seating',
  'decor',
  'specialists',
  'equipment',
  'hallReady',
  'done',
  'reportClosed',
];
export const TASK_STATUSES = ['todo', 'doing', 'review', 'done'];
export const progress = (tasks) => {
  const req = tasks.filter((t) => t.required);
  return req.length
    ? Math.round((req.filter((t) => t.status === 'done').length / req.length) * 100)
    : 0;
};
