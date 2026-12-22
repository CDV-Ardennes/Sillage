/** The two long parts of an import: reading the files (ADR 0027), then saving the ticked sessions, also from Garmin. */
import { getAuthSnapshot } from '@/auth/session';
import { MAX_FILE_BYTES } from '@/constants/imports';
import type { BoatType } from '@/sessions/boat-types';
import { getSavedSessions, saveImportedSession } from '@/sessions/storage';
import type { SessionOrigin } from '@/sessions/types';
import { isMeasuring } from '@/speed/session';

import { extractEntry, isArchive, listFitEntries } from './archive';
import type { PickedFile } from './files';
import { readFit } from './fit';
import { toFoundSession, type FoundSession, type Refusal } from './found-session';
import type { MeasuredTrack } from './measure';
import { findBlock } from './selection';

export type RefusedFile = { name: string; reason: Refusal };

export type FoundFiles = {
  /** The newest first, each one once. */
  sessions: FoundSession[];
  refused: RefusedFile[];
};

export type ChosenSession = {
  id: string;
  boatType: BoatType;
  origin: SessionOrigin;
  /** Gives the points, or the reason why nothing can be imported. It can need the network. */
  read: () => Promise<MeasuredTrack | Refusal>;
};

/** Between two blocks of work: long enough for the app to draw and to answer to a touch. */
const PAUSE_MS = 16;

function pause(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
}

/** `onProgress` gets the number of files already read. `isCancelled` is asked before each file. */
export async function readFiles(
  files: readonly PickedFile[],
  profileId: string,
  onProgress: (done: number) => void,
  isCancelled: () => boolean,
): Promise<FoundFiles> {
  const sessions = new Map<string, FoundSession>();
  const refused: RefusedFile[] = [];

  const add = async (name: string, read: () => Uint8Array) => {
    await pause();
    try {
      const recording = await readFit(read());
      await pause();
      const found = await toFoundSession(recording, profileId);
      if (typeof found === 'string') {
        refused.push({ name, reason: found });
      } else if (!sessions.has(found.id)) {
        sessions.set(found.id, found);
      }
    } catch {
      refused.push({ name, reason: 'unreadable' });
    }
  };

  const addFile = async (file: PickedFile) => {
    if (file.size !== null && file.size > MAX_FILE_BYTES) {
      refused.push({ name: file.name, reason: 'tooLarge' });
      return;
    }
    const bytes = await file.read();
    if (!isArchive(bytes)) {
      await add(file.name, () => bytes);
      return;
    }
    const entries = listFitEntries(bytes);
    if (entries.length === 0) {
      refused.push({ name: file.name, reason: 'noTrack' });
    }
    for (const entry of entries) {
      if (isCancelled()) {
        return;
      }
      if (entry.size > MAX_FILE_BYTES) {
        refused.push({ name: entry.name, reason: 'tooLarge' });
      } else {
        await add(entry.name, () => extractEntry(bytes, entry));
      }
    }
  };

  for (const [index, file] of files.entries()) {
    try {
      if (!isCancelled()) {
        onProgress(index);
        await addFile(file);
      }
    } catch {
      refused.push({ name: file.name, reason: 'unreadable' });
    } finally {
      file.discard();
    }
  }

  return {
    sessions: [...sessions.values()].sort((one, other) => other.startedAt - one.startedAt),
    refused,
  };
}

export type SaveResult = {
  savedCount: number;
  /** The sessions that the phone couldn't save. */
  failedIds: ReadonlySet<string>;
  /** A measurement has started: the sessions left aren't saved. */
  isInterrupted: boolean;
};

/** Saves one session at a time. A failure doesn't stop the others. */
export async function saveSessions(
  chosen: readonly ChosenSession[],
  profileId: string,
  onProgress: (done: number) => void,
  isCancelled: () => boolean,
): Promise<SaveResult> {
  const failedIds = new Set<string>();
  let savedCount = 0;
  let isInterrupted = false;

  for (const [index, { id, boatType, origin, read }] of chosen.entries()) {
    onProgress(index);
    await pause();
    if (isCancelled()) {
      break;
    }
    let measured: MeasuredTrack | Refusal;
    try {
      measured = await read();
    } catch {
      failedIds.add(id);
      continue;
    }
    // Reading can take time: everything is checked after it.
    const auth = getAuthSnapshot();
    if (isCancelled() || auth.status !== 'loggedIn' || auth.profile.id !== profileId) {
      break;
    }
    if (isMeasuring()) {
      isInterrupted = true;
      break;
    }
    try {
      if (typeof measured === 'string') {
        throw new Error(`Nothing can be imported: ${measured}`);
      }
      const { startedAt, endedAt, bests, track } = measured;
      const saved = getSavedSessions(profileId);
      // The list can be older than the last measurement.
      if (
        saved.status === 'error' ||
        findBlock({ id, startedAt, endedAt }, saved.sessions) !== null
      ) {
        throw new Error('The session cannot be saved');
      }
      saveImportedSession(id, { profileId, boatType, startedAt, endedAt, bests }, track, origin);
      savedCount += 1;
    } catch {
      failedIds.add(id);
    }
  }

  return { savedCount, failedIds, isInterrupted };
}
