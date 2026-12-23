/** The rankings of the API (ADR 0023): the best speed of each sailor. */
import { request } from '@/api/client';
import type { RankedBoatType } from '@/sessions/boat-types';
import type { BestDistance } from '@/speed/best';

export type RankingQuery = {
  boatType: RankedBoatType;
  distance: BestDistance;
  /** Null: everywhere. */
  areaId: string | null;
  /** Null: all the sailors. Otherwise the members of this club, from rank 1. */
  clubId: string | null;
};

export type RankingEntry = {
  /** Two sailors never have the same rank. */
  rank: number;
  nickname: string;
  speedKn: number;
  /** The day of the session: `2026-12-22`. */
  date: string;
  /** The name of the club. */
  club: string | null;
};

export type Ranking = {
  /** The first 100 sailors. */
  entries: readonly RankingEntry[];
  /** The sailor of this phone, also when they are in the entries. Null without a speed in this ranking. */
  me: RankingEntry | null;
};

type EntryPayload = {
  rank: number;
  nickname: string;
  speed: number;
  date: string;
  /** A former API doesn't send it. */
  club?: string | null;
};

export function rankingPath({ boatType, distance, areaId, clubId }: RankingQuery): string {
  const area = areaId === null ? '' : `&area=${encodeURIComponent(areaId)}`;
  const club = clubId === null ? '' : `&club=${encodeURIComponent(clubId)}`;

  return `/api/rankings?boatType=${boatType}&distance=${distance}${area}${club}`;
}

/** `path` comes from `rankingPath`. */
export async function fetchRanking(path: string, signal?: AbortSignal): Promise<Ranking> {
  const response = await request('GET', path, { signal });
  const payload: unknown = await response.json();
  if (!isRanking(payload)) {
    throw new Error(`GET ${path} answered an unexpected payload`);
  }

  return {
    entries: payload.entries.map(toEntry),
    me: payload.me === null ? null : toEntry(payload.me),
  };
}

function toEntry({ rank, nickname, speed, date, club = null }: EntryPayload): RankingEntry {
  return { rank, nickname, speedKn: speed, date, club };
}

function isRanking(value: unknown): value is { entries: EntryPayload[]; me: EntryPayload | null } {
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
    'speed' in value &&
    typeof value.speed === 'number' &&
    'date' in value &&
    typeof value.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value.date) &&
    (!('club' in value) || value.club === null || typeof value.club === 'string')
  );
}
