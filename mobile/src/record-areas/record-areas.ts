import type { FeatureCollection, Polygon } from 'geojson';

import { fetchCollection } from '@/api/client';

/** An area on the water inside which the runs are ranked. */
export type RecordArea = {
  id: string;
  name: string;
  polygon: Polygon;
};

/** West, south, east, north. */
export type Bounds = [west: number, south: number, east: number, north: number];

export function fetchRecordAreas(signal?: AbortSignal): Promise<RecordArea[]> {
  return fetchCollection('/api/record_areas', isRecordArea, signal);
}

export function toFeatureCollection(
  areas: readonly RecordArea[],
): FeatureCollection<Polygon, { id: string }> {
  return {
    type: 'FeatureCollection',
    features: areas.map(({ id, polygon }) => ({
      type: 'Feature',
      geometry: polygon,
      properties: { id },
    })),
  };
}

/** The smallest box around every area, null without any area. */
export function boundsOf(areas: readonly RecordArea[]): Bounds | null {
  const positions = areas.flatMap(({ polygon }) => polygon.coordinates.flat());
  if (positions.length === 0) {
    return null;
  }
  const longitudes = positions.map(([longitude]) => longitude);
  const latitudes = positions.map(([, latitude]) => latitude);

  return [
    Math.min(...longitudes),
    Math.min(...latitudes),
    Math.max(...longitudes),
    Math.max(...latitudes),
  ];
}

function isRecordArea(value: unknown): value is RecordArea {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string' &&
    'name' in value &&
    typeof value.name === 'string' &&
    'polygon' in value &&
    isPolygon(value.polygon)
  );
}

function isPolygon(value: unknown): value is Polygon {
  return (
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    value.type === 'Polygon' &&
    'coordinates' in value &&
    Array.isArray(value.coordinates) &&
    value.coordinates.every((ring) => Array.isArray(ring) && ring.every(isPosition))
  );
}

function isPosition(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.length >= 2 &&
    value.every((coordinate) => typeof coordinate === 'number')
  );
}
