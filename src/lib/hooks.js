import { useEffect, useState } from 'react';
import { useApp } from './store';

/** Production / runtime per bucket for 'today' | 'week' | 'month'. */
export function useSeries(range, scope = {}) {
  const { getSeries, plants } = useApp();
  const [state, setState] = useState({ loading: true, error: '', data: null });
  const ready = plants.length > 0;
  const key = (typeof range === 'string' ? range : `${range.from}_${range.to}`) + `_${scope.plantId||''}_${scope.machineId||''}`;
  useEffect(() => {
    if (!ready) return undefined;
    let dead = false;
    setState((s) => ({ ...s, loading: true, error: '' }));
    Promise.resolve(getSeries(range,scope))
      .then((data) => !dead && setState({ loading: false, error: '', data }))
      .catch((e) => !dead && setState({ loading: false, error: e.message, data: null }));
    return () => { dead = true; };
    // Re-fetch when the range changes or the first data arrives; not on every live tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ready]);
  return state;
}

export function useTitle(title) {
  useEffect(() => { document.title = `${title} | Factory Live`; }, [title]);
}
