import { useCallback, useState } from 'react';
import { useToast } from '../context/ToastContext.jsx';
// Батырма әрекеті: бос емес күйі, қате және сәтті хабарлама, қайта басудан қорғау.
export function useAction(after) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const run = useCallback(
    async (fn, success = 'saved') => {
      setBusy(true);
      try {
        const r = await fn();
        toast(success);
        after?.();
        return r ?? true;
      } catch (e) {
        toast(e.code || e.message, true);
        return false;
      } finally {
        setBusy(false);
      }
    },
    [after, toast],
  );
  return [run, busy];
}
