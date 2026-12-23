import { useEffect, useRef, useState } from 'react';

import { fetchPoints, type GarminActivity } from '@/garmin/activities';
import { getGarminSnapshot, setIgnored, syncGarmin } from '@/garmin/sync';
import { importableActivities } from '@/hooks/use-garmin';
import type { ImportChoice, ImportState } from '@/hooks/use-session-import';
import { saveSessions } from '@/imports/import';
import { measureTrack } from '@/imports/measure';
import { tickSailing } from '@/imports/selection';
import {
  getDeletedIds,
  getLastBoatType,
  getSavedSessions,
  setLastBoatType,
} from '@/sessions/storage';

const none: ImportState<GarminActivity> = { step: 'none', hasFailed: false };

function readActivities(profileId: string) {
  const saved = getSavedSessions(profileId);

  return importableActivities(
    getGarminSnapshot().activities,
    saved.status === 'ready' ? saved.sessions : [],
    getDeletedIds(profileId),
  );
}

/** The import of the activities that Garmin sent to the API, for a sailor (ADR 0028). */
export function useGarminImport(profileId: string | null) {
  const [state, setState] = useState<ImportState<GarminActivity>>(none);
  const [isRestoring, setIsRestoring] = useState(false);
  /** Changes when the sailor cancels or logs out: the work in progress stops. */
  const run = useRef(0);

  useEffect(
    () => () => {
      run.current += 1;
      setState(none);
    },
    [profileId],
  );

  const change = (changes: Partial<ImportChoice<GarminActivity>>): void => {
    setState((now) =>
      now.step === 'choosing' ? { ...now, choice: { ...now.choice, ...changes } } : now,
    );
  };

  const choose = (sessions: GarminActivity[], ticked: ReadonlySet<string>): void =>
    setState({
      step: 'choosing',
      choice: {
        sessions,
        refused: [],
        ticked,
        boatType: getLastBoatType(),
        ownBoatTypes: new Map(),
        failedIds: new Set(),
      },
    });

  const open = (): void => {
    if (profileId !== null) {
      const { offered } = readActivities(profileId);
      choose(offered, tickSailing(offered, []));
    }
  };

  /** Brings the ignored activities back in the list, which it opens if needed. They aren't ticked. */
  const showIgnored = async (): Promise<void> => {
    if (profileId === null || isRestoring) {
      return;
    }
    setIsRestoring(true);
    const current = run.current;
    const { ignored } = readActivities(profileId);
    let hasFailed = false;
    for (const { id } of ignored) {
      try {
        await setIgnored(id, false);
      } catch {
        hasFailed = true;
      }
    }
    setIsRestoring(false);
    if (run.current !== current) {
      return;
    }
    const { offered } = readActivities(profileId);
    if (offered.length === 0) {
      setState({ step: 'none', hasFailed });
    } else if (state.step === 'choosing') {
      change({ sessions: offered });
    } else {
      choose(offered, new Set());
    }
  };

  /** Imports `sessions`, the ticked ones, and ignores the others. */
  const save = async (
    choice: ImportChoice<GarminActivity>,
    sessions: readonly GarminActivity[],
  ): Promise<void> => {
    if (profileId === null) {
      return;
    }
    const chosen = sessions.flatMap((activity) => {
      const boatType = choice.ownBoatTypes.get(activity.id) ?? choice.boatType;

      return boatType === null
        ? []
        : [
            {
              id: activity.id,
              boatType,
              origin: { source: 'garmin' as const, device: activity.device },
              read: async () => measureTrack(await fetchPoints(activity.id)),
            },
          ];
    });
    if (choice.boatType !== null) {
      setLastBoatType(choice.boatType);
    }
    const current = run.current;
    const isCancelled = () => run.current !== current;
    const total = Math.max(1, chosen.length);
    setState({ step: 'saving', done: 0, total });
    const { savedCount, failedIds, isInterrupted } = await saveSessions(
      chosen,
      profileId,
      (done) => setState({ step: 'saving', done, total }),
      isCancelled,
    );
    const failed = new Set(failedIds);
    if (!isInterrupted) {
      const importedIds = new Set(sessions.map(({ id }) => id));
      for (const { id } of choice.sessions.filter((session) => !importedIds.has(session.id))) {
        if (isCancelled()) {
          return;
        }
        try {
          await setIgnored(id, true);
        } catch {
          failed.add(id);
        }
      }
    }
    if (isCancelled()) {
      return;
    }
    if (failed.size > 0 || isInterrupted) {
      const { offered } = readActivities(profileId);
      setState({ step: 'choosing', choice: { ...choice, sessions: offered, failedIds: failed } });
      // An activity can be gone: imported on another phone, or too old.
      void syncGarmin();
    } else {
      setState(savedCount > 0 ? { step: 'done', count: savedCount } : none);
    }
  };

  return {
    state,
    isRestoring,
    open,
    showIgnored,
    change,
    save,
    /** Also after the end. The sessions already saved stay. */
    close: () => {
      run.current += 1;
      setState(none);
    },
  };
}
