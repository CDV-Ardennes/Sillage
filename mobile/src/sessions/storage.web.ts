/**
 * Web build: no measurement, so nothing to save. Same API as `storage.ts`, without loading SQLite.
 */
import type { BoatType } from '@/sessions/boat-types';
import type { SavedSession, SavedSessions, TrackPoint } from '@/sessions/types';

export const isStorageSupported = false;

const noSessions: SavedSessions = { status: 'ready', sessions: [] };
const noIds: ReadonlySet<string> = new Set();

export function subscribeToSavedSessions(): () => void {
  return () => {};
}

export function getSavedSessions(): SavedSessions {
  return noSessions;
}

export function getDeletedIds(): ReadonlySet<string> {
  return noIds;
}

export function saveSession(): void {}

export function saveImportedSession(): void {}

export function getUnsentSessions(): SavedSession[] {
  return [];
}

export function getTrack(): TrackPoint[] {
  return [];
}

export function markUploaded(): void {}

export function markRanked(): void {}

export function adoptSessions(): void {}

export function deleteSession(): void {}

export function forgetDeletion(): void {}

export function deleteSessionsOf(): void {}

export function getLastBoatType(): BoatType | null {
  return null;
}

export function setLastBoatType(): void {}
