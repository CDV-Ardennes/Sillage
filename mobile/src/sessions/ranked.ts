import { request } from '@/api/client';
import { isRankedBoatType } from '@/sessions/boat-types';
import { markRanked } from '@/sessions/storage';
import type { SavedSession } from '@/sessions/types';

/** The API has the session, and it can be in a ranking (ADR 0023, 0025). */
export function canBeRanked(
  { isUploaded, boatType, bests }: SavedSession,
  hasCourseTime: boolean,
): boolean {
  return (
    isUploaded &&
    isRankedBoatType(boatType) &&
    (hasCourseTime || Object.values(bests).some((kn) => kn !== null))
  );
}

/**
 * Takes a session out of the rankings, or puts it back. The API first: the phone only remembers what the API knows.
 * Throws when it fails. Sending it again is always safe.
 */
export async function setSessionRanked(sessionId: string, isRanked: boolean): Promise<void> {
  await request('PATCH', `/api/speed_sessions/${sessionId}`, { body: { ranked: isRanked } });
  markRanked(sessionId, isRanked);
}
