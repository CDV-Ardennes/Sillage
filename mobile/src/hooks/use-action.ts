import { useEffect, useRef, useState } from 'react';

import { ApiError } from '@/api/client';

/**
 * Runs one request at a time for a screen. `failure` is the text shown when the API gives none. It can depend on the
 * error.
 */
export function useAction(failure: string | ((reason: unknown) => string)) {
  const [running, setRunning] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  return {
    /** The name of the action that is running. */
    running,
    error,
    clearError: () => setError(null),
    run: async (name: string, action: () => Promise<void>): Promise<boolean> => {
      if (running !== null) {
        return false;
      }
      setRunning(name);
      setError(null);
      try {
        await action();

        return true;
      } catch (reason) {
        // The API writes its violations for the sailor. The other errors are technical.
        const violation = reason instanceof ApiError ? reason.violations[0] : undefined;
        if (isMounted.current) {
          setError(violation ?? (typeof failure === 'string' ? failure : failure(reason)));
        }

        return false;
      } finally {
        if (isMounted.current) {
          setRunning(null);
        }
      }
    },
  };
}
