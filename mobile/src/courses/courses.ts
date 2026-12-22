/** The courses of the API (ADR 0025): two lines between which the sessions are timed. */
import type { FeatureCollection, LineString, Point, Position } from 'geojson';

import { fetchCollection } from '@/api/client';
import { isPositionList } from '@/api/geojson';

const COURSE_DIRECTIONS = ['one_way', 'any', 'round_trip'] as const;
const SAILED_DIRECTIONS = ['start_to_finish', 'finish_to_start'] as const;

/** How a course is sailed. */
export type CourseDirection = (typeof COURSE_DIRECTIONS)[number];

/** The direction of one run. For a round trip, it is the one of the first half. */
export type SailedDirection = (typeof SAILED_DIRECTIONS)[number];

export type Course = {
  id: string;
  name: string;
  /** Two points. */
  startLine: LineString;
  finishLine: LineString;
  direction: CourseDirection;
};

/** What the map draws: the lines, their names, and the arrows of a one-way course. */
export type CourseFeature =
  | { id: string; kind: 'line' }
  | { id: string; kind: 'name'; name: string }
  | { id: string; kind: 'arrow'; bearing: number };

export function fetchCourses(signal?: AbortSignal): Promise<Course[]> {
  return fetchCollection('/api/courses', isCourse, signal);
}

export function isSailedDirection(value: unknown): value is SailedDirection {
  return SAILED_DIRECTIONS.some((direction) => direction === value);
}

export function toCourseFeatures(
  courses: readonly Course[],
  names: { start: string; finish: string },
): FeatureCollection<LineString | Point, CourseFeature> {
  return {
    type: 'FeatureCollection',
    features: courses.flatMap(({ id, startLine, finishLine, direction }) => {
      const middles = [middleOf(startLine), middleOf(finishLine)] as const;
      const bearing = bearingOf(...middles);

      return [
        ...[startLine, finishLine].map((geometry) => ({
          type: 'Feature' as const,
          geometry,
          properties: { id, kind: 'line' as const },
        })),
        ...[
          { line: startLine, name: names.start },
          { line: finishLine, name: names.finish },
        ].map(({ line, name }) => ({
          type: 'Feature' as const,
          geometry: { type: 'Point' as const, coordinates: northEndOf(line) },
          properties: { id, kind: 'name' as const, name },
        })),
        ...(direction === 'one_way' ? middles : []).map((coordinates) => ({
          type: 'Feature' as const,
          geometry: { type: 'Point' as const, coordinates },
          properties: { id, kind: 'arrow' as const, bearing },
        })),
      ];
    }),
  };
}

function middleOf({ coordinates: [first, last] }: LineString): Position {
  return [(first[0] + last[0]) / 2, (first[1] + last[1]) / 2];
}

/** The name is above the line: it doesn't cover it. */
function northEndOf({ coordinates: [first, last] }: LineString): Position {
  return first[1] >= last[1] ? first : last;
}

/** In degrees from the north, clockwise. Exact enough over a lake. */
function bearingOf(from: Position, to: Position): number {
  const east = (to[0] - from[0]) * Math.cos((from[1] * Math.PI) / 180);

  return (Math.atan2(east, to[1] - from[1]) * 180) / Math.PI;
}

function isCourse(value: unknown): value is Course {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string' &&
    'name' in value &&
    typeof value.name === 'string' &&
    'startLine' in value &&
    isLine(value.startLine) &&
    'finishLine' in value &&
    isLine(value.finishLine) &&
    'direction' in value &&
    COURSE_DIRECTIONS.some((direction) => direction === value.direction)
  );
}

function isLine(value: unknown): value is LineString {
  return (
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    value.type === 'LineString' &&
    'coordinates' in value &&
    isPositionList(value.coordinates) &&
    value.coordinates.length === 2
  );
}
