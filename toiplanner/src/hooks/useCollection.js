import { useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import { projects } from '../services/app.js';
import { useAction } from './useAction.js';
import { useAsync } from './useAsync.js';
// Жоба ішіндегі кез келген тізімге арналған CRUD бизнес-логикасы.
export function useCollection(name) {
  const { pid, user } = useOutletContext();
  const state = useAsync(() => projects.items(pid, user, name), [pid, user.uid, name]);
  const [run, busy] = useAction(state.reload);
  const save = useCallback(
    (item) => run(() => projects.saveItem(pid, user, name, item)),
    [run, pid, user, name],
  );
  const remove = useCallback(
    (item) => run(() => projects.removeItem(pid, user, name, item)),
    [run, pid, user, name],
  );
  return { state, items: state.data || [], save, remove, busy, run };
}
