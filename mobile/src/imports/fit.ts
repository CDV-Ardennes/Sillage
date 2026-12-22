/** Reads a FIT file, the format of the watches. Only what a session needs leaves this file (ADR 0027). */
import FitParser from 'fit-file-parser';

import type { TrackPoint } from '@/sessions/types';

export type Recording = {
  /** The points that have a time, a position and a speed. */
  points: TrackPoint[];
  /** Code of the FIT format, such as `sailing`. Null when the file has none. */
  sport: string | null;
  /** Meters, as counted by the watch. */
  distance: number | null;
  /** Of the watch. */
  serialNumber: number | null;
  /** When the watch created the file, in milliseconds since epoch. */
  createdAt: number | null;
};

type ParsedFit = Awaited<ReturnType<FitParser['parseAsync']>>;
type ParsedRecord = NonNullable<ParsedFit['records']>[number];

const noRecording: Recording = {
  points: [],
  sport: null,
  distance: null,
  serialNumber: null,
  createdAt: null,
};

function toTime(date: unknown): number | null {
  const time = date instanceof Date ? date.getTime() : NaN;

  return Number.isFinite(time) ? time : null;
}

function toPoint(record: ParsedRecord): TrackPoint | null {
  const timestamp = toTime(record.timestamp);
  const latitude = record.position_lat;
  const longitude = record.position_long;
  // The recent watches only write the enhanced one, which has more digits.
  const speed = record.enhanced_speed ?? record.speed;
  if (timestamp === null || latitude == null || longitude == null || speed == null) {
    return null;
  }

  return { timestamp, latitude, longitude, speed, accuracy: record.gps_accuracy ?? null };
}

/** The sport of the file. Several ones, such as a triathlon, are `multisport`. */
function readSport({ sessions = [], sports = [] }: ParsedFit): string | null {
  const [first, ...others] = new Set(
    (sessions.length > 0 ? sessions : sports).flatMap(({ sport }) => sport ?? []),
  );
  if (first === undefined) {
    return null;
  }

  return others.length > 0 ? 'multisport' : String(first);
}

function readDistance({ sessions = [], records = [] }: ParsedFit): number | null {
  const distances = sessions.flatMap(({ total_distance: distance }) => distance ?? []);

  return distances.length > 0
    ? distances.reduce((sum, distance) => sum + distance, 0)
    : (records.findLast(({ distance }) => distance != null)?.distance ?? null);
}

/** Throws when the file isn't a FIT file, or is damaged. */
export async function readFit(bytes: Uint8Array): Promise<Recording> {
  // A copy, because the parser wants a whole buffer and `bytes` can be a part of one.
  const parsed = await new FitParser().parseAsync(new Uint8Array(bytes).buffer);
  const file = parsed.file_ids?.[0];
  // A planned route also has points with a time and a speed, but nobody sailed it.
  if (file?.type !== undefined && file.type !== 'activity') {
    return noRecording;
  }

  return {
    points: (parsed.records ?? []).flatMap((record) => toPoint(record) ?? []),
    sport: readSport(parsed),
    distance: readDistance(parsed),
    serialNumber: file?.serial_number ?? null,
    createdAt: toTime(file?.time_created),
  };
}
