import { useCallback, useEffect, useState } from 'react';
import { withTimeout } from '../domain/async.js';
// Ескірген жауап жаңасын баспайды: әр сұраудың өз AbortController-і бар.
export function useAsync(fn, deps) {
  const [state, setState] = useState({ data: null, error: null, loading: true, key: null });
  const [tick, setTick] = useState(0);
  const key = JSON.stringify(deps);
  useEffect(() => {
    const ctrl = new AbortController();
    setState((s) => ({ data: s.key === key ? s.data : null, error: null, loading: true, key }));
    withTimeout(() => fn(ctrl.signal)).then(
      (data) => {
        if (!ctrl.signal.aborted) setState({ data, error: null, loading: false, key });
      },
      (error) => {
        if (!ctrl.signal.aborted) setState({ data: null, error, loading: false, key });
      },
    );
    return () => ctrl.abort();
  }, [key, tick]); // eslint-disable-line react-hooks/exhaustive-deps
  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}
