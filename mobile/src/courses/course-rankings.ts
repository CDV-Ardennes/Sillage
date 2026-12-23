/** The rankings of the courses (ADR 0025): the best time of each sailor. */
import { request } from '@/api/client';
import { isSailedDirection, type SailedDirection } from '@/courses/courses';
import type { RankedBoatType } from '@/sessions/boat-types';

export type CourseRankingEntry = {
  /** Two sailors never have the same rank. */
  rank: number;
  nickname: string;
  /** In milliseconds. */
  time: number;
  /** The day of the session: `2026-12-22`. */
  date: string;
  direction: SailedDirection;
  /** The name of the club. */
  club: string | null;
};

/** A former API doesn't send the club. */
type EntryPayload = Omit<CourseRankingEntry, 'club'> & { club?: string | null };

export type CourseRanking = {
  /** The first 100 sailors. */
  entries: readonly CourseRankingEntry[];
  /** The sailor of this phone, also when they are in the entries. Null without a time on this course. */
  me: CourseRankingEntry | null;
};

/** Without a club, all the sailors are ranked. Otherwise its members, from rank 1. */
export function courseRankingPath(
  courseId: string,
  boatType: RankedBoatType,
  clubId: string | null,
): string {
  const club = clubId === null ? '' : `&club=${encodeURIComponent(clubId)}`;

  return `/api/course_rankings?course=${encodeURIComponent(courseId)}&boatType=${boatType}${club}`;
}

/** `path` comes from `courseRankingPath`. */
export async function fetchCourseRanking(
  path: string,
  signal?: AbortSignal,
): Promise<CourseRanking> {
  const response = await request('GET', path, { signal });
  const payload: unknown = await response.json();
  if (!isCourseRanking(payload)) {
    throw new Error(`GET ${path} answered an unexpected payload`);
  }

  return {
    entries: payload.entries.map(toEntry),
    me: payload.me === null ? null : toEntry(payload.me),
  };
}

function toEntry({ club = null, ...entry }: EntryPayload): CourseRankingEntry {
  return { ...entry, club };
}

function isCourseRanking(
  value: unknown,
): value is { entries: EntryPayload[]; me: EntryPayload | null } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'entries' in value &&
    Array.isArray(value.entries) &&
    value.entries.every(isEntry) &&
    'me' in value &&
    (value.me === null || isEntry(value.me))
  );
}

function isEntry(value: unknown): value is EntryPayload {
  return (
    typeof value === 'object' &&
    value !== null &&
    'rank' in value &&
    typeof value.rank === 'number' &&
    'nickname' in value &&
    typeof value.nickname === 'string' &&
    'time' in value &&
    typeof value.time === 'number' &&
    'date' in value &&
    typeof value.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value.date) &&
    'direction' in value &&
    isSailedDirection(value.direction) &&
    (!('club' in value) || value.club === null || typeof value.club === 'string')
  );
}
