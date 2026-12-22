import { useEffect, useState } from 'react';

import { fetchRanking, rankingPath, type Ranking, type RankingQuery } from '@/rankings/rankings';

/** The last answer. `ranking` is null after a failure. */
type Answer = { path: string; ranking: Ranking | null };

type RankingState = {
  /** `idle`: a choice is missing. */
  status: 'idle' | 'loading' | 'ready' | 'error';
  ranking: Ranking | null;
  retry: () => void;
};

/** Loads the ranking for each choice, and each time `active` becomes true. */
export function useRanking(query: RankingQuery | null, active: boolean): RankingState {
  const path = query === null ? null : rankingPath(query);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!active || path === null) {
      return;
    }
    const controller = new AbortController();
    const publish = (ranking: Ranking | null) => {
      if (!controller.signal.aborted) {
        setAnswer({ path, ranking });
      }
    };
    fetchRanking(path, controller.signal).then(publish, () => publish(null));
    return () => controller.abort();
  }, [active, path, attempt]);

  // The answer for another choice is never shown.
  const current = answer?.path === path ? answer : null;

  return {
    status:
      path === null
        ? 'idle'
        : current === null
          ? 'loading'
          : current.ranking === null
            ? 'error'
            : 'ready',
    ranking: current?.ranking ?? null,
    retry: () => {
      setAnswer(null);
      setAttempt((previous) => previous + 1);
    },
  };
}
