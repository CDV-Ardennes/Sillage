/** The courses of the API (ADR 0025): lines that the sessions cross in order, and between which they are timed. */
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
  /** Between the two others, in order. */
  intermediateLines: LineString[];
  direction: CourseDirection;
};

/** A former API doesn't send the intermediate lines. */
type CoursePayload = Omit<Course, 'intermediateLines'> & { intermediateLines?: LineString[] };

type LineNames = { start: string; finish: string };

/**
 * What the map draws: the lines, their names or numbers, and the arrows of a one-way course. The intermediate lines are
 * lighter.
 */
export type CourseFeature = { id: string; isIntermediate: boolean } & (
  { kind: 'line' } | { kind: 'name'; name: string } | { kind: 'arrow'; bearing: number }
);

export async function fetchCourses(signal?: AbortSignal): Promise<Course[]> {
  const courses = await fetchCollection('/api/courses', isCourse, signal);

  return courses.map(({ intermediateLines = [], ...course }) => ({
    ...course,
    intermediateLines,
  }));
}

export function isSailedDirection(value: unknown): value is SailedDirection {
  return SAILED_DIRECTIONS.some((direction) => direction === value);
}

/** The names of the lines, in order: the intermediate ones have a number. */
export function lineNamesOf({ intermediateLines }: Course, { start, finish }: LineNames): string[] {
  return [start, ...intermediateLines.map((_line, index) => String(index + 1)), finish];
}

export function toCourseFeatures(
  courses: readonly Course[],
  names: LineNames,
): FeatureCollection<LineString | Point, CourseFeature> {
  return {
    type: 'FeatureCollection',
    features: courses.flatMap((course) => {
      const { id, startLine, finishLine, intermediateLines, direction } = course;
      const lineNames = lineNamesOf(course, names);
      const lines = [startLine, ...intermediateLines, finishLine].map((geometry, index, all) => ({
        geometry,
        name: lineNames[index],
        middle: middleOf(geometry),
        shared: { id, isIntermediate: index > 0 && index < all.length - 1 },
      }));

      return [
        ...lines.map(({ geometry, shared }) => ({
          type: 'Feature' as const,
          geometry,
          properties: { ...shared, kind: 'line' as const },
        })),
        ...lines.map(({ geometry, name, shared }) => ({
          type: 'Feature' as const,
          geometry: { type: 'Point' as const, coordinates: northEndOf(geometry) },
          properties: { ...shared, kind: 'name' as const, name },
        })),
        ...(direction === 'one_way' ? lines : []).map(({ middle, shared }, index) => {
          // Towards the next line. The last one keeps the direction in which the boat arrives.
          const from = Math.min(index, lines.length - 2);

          return {
            type: 'Feature' as const,
            geometry: { type: 'Point' as const, coordinates: middle },
            properties: {
              ...shared,
              kind: 'arrow' as const,
              bearing: bearingOf(lines[from].middle, lines[from + 1].middle),
            },
          };
        }),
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

function isCourse(value: unknown): value is CoursePayload {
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
    (!('intermediateLines' in value) ||
      (Array.isArray(value.intermediateLines) && value.intermediateLines.every(isLine))) &&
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
