import { useEffect, useState } from 'react';

import { fetchRecordAreas, type RecordArea } from '@/record-areas/record-areas';

type RecordAreas = {
  areas: readonly RecordArea[];
  status: 'loading' | 'ready' | 'error';
  retry: () => void;
};

/** Loads the areas each time `active` becomes true. A failed reload keeps the areas already loaded. */
export function useRecordAreas(active: boolean): RecordAreas {
  const [areas, setAreas] = useState<RecordArea[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!active) {
      return;
    }
    const controller = new AbortController();
    fetchRecordAreas(controller.signal).then(
      (loaded) => {
        if (!controller.signal.aborted) {
          setAreas(loaded);
          setFailed(false);
        }
      },
      () => {
        if (!controller.signal.aborted) {
          setFailed(true);
        }
      },
    );
    return () => controller.abort();
  }, [active, attempt]);

  return {
    areas: areas ?? [],
    status: areas !== null ? 'ready' : failed ? 'error' : 'loading',
    retry: () => {
      setFailed(false);
      setAttempt((previous) => previous + 1);
    },
  };
}
