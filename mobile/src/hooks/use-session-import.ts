import { useEffect, useRef, useState } from 'react';

import { pickFiles } from '@/imports/files';
import type { FoundSession } from '@/imports/found-session';
import { readFiles, saveSessions, type RefusedFile } from '@/imports/import';
import { tickSailing, type Candidate } from '@/imports/selection';
import type { BoatType } from '@/sessions/boat-types';
import { getLastBoatType, getSavedSessions, setLastBoatType } from '@/sessions/storage';

/** The files and Garmin give their own type of sessions. */
export type ImportChoice<Session extends Candidate = FoundSession> = {
  sessions: readonly Session[];
  refused: readonly RefusedFile[];
  /** The ids of the ticked sessions. */
  ticked: ReadonlySet<string>;
  /** For every session without its own. Null until the first choice on this phone. */
  boatType: BoatType | null;
  /** Chosen for one session, by id. */
  ownBoatTypes: ReadonlyMap<string, BoatType>;
  /** The phone couldn't save them. */
  failedIds: ReadonlySet<string>;
};

export type ImportState<Session extends Candidate = FoundSession> =
  /** `hasFailed`: the list couldn't open, for example without the picker of the phone. */
  | { step: 'none'; hasFailed: boolean }
  | { step: 'reading'; done: number; total: number }
  | { step: 'choosing'; choice: ImportChoice<Session> }
  | { step: 'saving'; done: number; total: number }
  | { step: 'done'; count: number };

const none: ImportState = { step: 'none', hasFailed: false };

/** The import of the files of a watch, for a sailor (ADR 0027). */
export function useSessionImport(profileId: string | null) {
  const [state, setState] = useState<ImportState>(none);
  /** Changes when the sailor cancels or logs out: the work in progress stops. */
  const run = useRef(0);
  const isPicking = useRef(false);

  useEffect(
    () => () => {
      run.current += 1;
    },
    [profileId],
  );

  const open = async (): Promise<void> => {
    if (profileId === null || isPicking.current) {
      return;
    }
    isPicking.current = true;
    const current = (run.current += 1);
    const isCancelled = () => run.current !== current;
    try {
      const files = await pickFiles();
      if (files === null) {
        return;
      }
      const total = files.length;
      const found = await readFiles(
        files,
        profileId,
        (done) => setState({ step: 'reading', done, total }),
        isCancelled,
      );
      if (isCancelled()) {
        return;
      }
      const saved = getSavedSessions(profileId);
      setState({
        step: 'choosing',
        choice: {
          ...found,
          ticked: tickSailing(found.sessions, saved.status === 'ready' ? saved.sessions : []),
          boatType: getLastBoatType(),
          ownBoatTypes: new Map(),
          failedIds: new Set(),
        },
      });
    } catch {
      setState({ step: 'none', hasFailed: true });
    } finally {
      isPicking.current = false;
    }
  };

  const change = (changes: Partial<ImportChoice>): void => {
    setState((now) =>
      now.step === 'choosing' ? { ...now, choice: { ...now.choice, ...changes } } : now,
    );
  };

  /** `sessions` are the ticked ones that can be imported. */
  const save = async (choice: ImportChoice, sessions: readonly FoundSession[]): Promise<void> => {
    if (profileId === null) {
      return;
    }
    const chosen = sessions.flatMap((session) => {
      const boatType = choice.ownBoatTypes.get(session.id) ?? choice.boatType;

      return boatType === null
        ? []
        : [
            {
              id: session.id,
              boatType,
              origin: { source: 'file' as const, device: null },
              read: async () => session,
            },
          ];
    });
    if (choice.boatType !== null) {
      setLastBoatType(choice.boatType);
    }
    const current = run.current;
    const isCancelled = () => run.current !== current;
    const { savedCount, failedIds, isInterrupted } = await saveSessions(
      chosen,
      profileId,
      (done) => setState({ step: 'saving', done, total: chosen.length }),
      isCancelled,
    );
    if (isCancelled()) {
      return;
    }
    setState(
      failedIds.size > 0 || isInterrupted
        ? { step: 'choosing', choice: { ...choice, failedIds } }
        : { step: 'done', count: savedCount },
    );
  };

  return {
    state,
    open,
    change,
    save,
    /** Also after the end. The sessions already saved stay. */
    close: () => {
      run.current += 1;
      setState(none);
    },
  };
}
