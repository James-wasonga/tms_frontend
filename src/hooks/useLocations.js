import { useEffect, useState } from 'react';
import { DataURLS } from '../utils/DataURLS';
import { request } from '../utils/api';

let cache = null;
let inflight = null;

const load = () => {
  if (!inflight) {
    inflight = request(DataURLS.locations).then((res) => {
      inflight = null;
      if (res.ok && Array.isArray(res.data)) {
        cache = res.data
          .map((l) => l?.name)
          .filter(Boolean)
          .sort((a, b) => a.localeCompare(b));
        return { list: cache, error: null };
      }
      return { list: [], error: res.error || 'Could not load locations.' };
    });
  }
  return inflight;
};

// Shared, cached list of location names.
const useLocations = () => {
  const [state, setState] = useState({ list: cache || [], loading: !cache, error: null });

  useEffect(() => {
    if (cache) return undefined;
    let alive = true;
    load().then(({ list, error }) => { if (alive) setState({ list, loading: false, error }); });
    return () => { alive = false; };
  }, []);

  return state;
};

export default useLocations;
