import { useEffect, useState } from 'react';

type Collection<T> = {
  items: readonly T[];
  status: 'loading' | 'ready' | 'error';
  retry: () => void;
};

/**
 * Loads a collection of the API each time `active` becomes true, and each time `version` changes. A failed reload keeps
 * what is already loaded. `fetchItems` must be a stable function.
 */
export function useCollection<T>(
  fetchItems: (signal: AbortSignal) => Promise<T[]>,
  active: boolean,
  version = 0,
): Collection<T> {
  const [items, setItems] = useState<T[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!active) {
      return;
    }
    const controller = new AbortController();
    fetchItems(controller.signal).then(
      (loaded) => {
        if (!controller.signal.aborted) {
          setItems(loaded);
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
  }, [fetchItems, active, version, attempt]);

  return {
    items: items ?? [],
    status: items !== null ? 'ready' : failed ? 'error' : 'loading',
    retry: () => {
      setFailed(false);
      setAttempt((previous) => previous + 1);
    },
  };
}
