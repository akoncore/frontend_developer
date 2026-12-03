import { useCallback } from 'react';
import { bookings } from '../services/app.js';
import { useAction } from './useAction.js';
import { useAsync } from './useAsync.js';
export function useBooking(bid, user) {
  const state = useAsync(() => bookings.details(bid, user), [bid, user.uid]);
  const [run, busy] = useAction(state.reload);
  const act = useCallback(
    (method, ...args) => run(() => bookings[method](bid, user, ...args)),
    [run, bid, user],
  );
  return { state, act, busy };
}
