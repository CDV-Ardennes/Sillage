import { useEffect, useState } from 'react';

type AnswerState<T> = {
  /** `idle`: there is no path, because a choice is missing. */
  status: 'idle' | 'loading' | 'ready' | 'error';
  answer: T | null;
  retry: () => void;
};

/**
 * Loads the answer of the API for each path, each time `active` becomes true, and each time `version` changes. The answer
 * for another path is never shown. `fetchAnswer` must be a stable function.
 */
export function useAnswer<T>(
  path: string | null,
  fetchAnswer: (path: string, signal: AbortSignal) => Promise<T>,
  active: boolean,
  version = 0,
): AnswerState<T> {
  /** The last one. `answer` is null after a failure. */
  const [last, setLast] = useState<{ path: string; answer: T | null } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!active || path === null) {
      return;
    }
    const controller = new AbortController();
    const publish = (answer: T | null) => {
      if (!controller.signal.aborted) {
        setLast({ path, answer });
      }
    };
    fetchAnswer(path, controller.signal).then(publish, () => publish(null));
    return () => controller.abort();
  }, [active, path, fetchAnswer, version, attempt]);

  const current = last?.path === path ? last : null;

  return {
    status:
      path === null
        ? 'idle'
        : current === null
          ? 'loading'
          : current.answer === null
            ? 'error'
            : 'ready',
    answer: current?.answer ?? null,
    retry: () => {
      setLast(null);
      setAttempt((previous) => previous + 1);
    },
  };
}
