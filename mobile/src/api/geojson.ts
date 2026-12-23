import type { Position } from 'geojson';

/** A type guard for a list of positions of a GeoJSON geometry. */
export function isPositionList(value: unknown): value is Position[] {
  return Array.isArray(value) && value.every(isPosition);
}

/** A type guard for one position. */
export function isPosition(value: unknown): value is Position {
  return (
    Array.isArray(value) &&
    value.length >= 2 &&
    value.every((coordinate) => typeof coordinate === 'number')
  );
}
