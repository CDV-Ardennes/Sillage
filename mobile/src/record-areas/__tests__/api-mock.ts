import type { Club } from '@/clubs/clubs';
import type { Course } from '@/courses/courses';
import type { RecordArea } from '@/record-areas/record-areas';

export const bairon: RecordArea = {
  id: '019b0000-0000-7000-8000-000000000001',
  name: 'Lac de Bairon',
  polygon: {
    type: 'Polygon',
    coordinates: [
      [
        [4.76, 49.52],
        [4.79, 49.52],
        [4.79, 49.54],
        [4.76, 49.52],
      ],
    ],
  },
};

export const vieillesForges: RecordArea = {
  id: '019b0000-0000-7000-8000-000000000002',
  name: 'Lac des Vieilles-Forges',
  polygon: {
    type: 'Polygon',
    coordinates: [
      [
        [4.58, 49.86],
        [4.63, 49.86],
        [4.63, 49.87],
        [4.58, 49.86],
      ],
    ],
  },
};

/** The « Classique du Lac ». */
export const classique: Course = {
  id: '019b0000-0000-7000-8000-000000000003',
  name: 'Classique du Lac',
  startLine: {
    type: 'LineString',
    coordinates: [
      [4.591939, 49.873891],
      [4.590103, 49.870352],
    ],
  },
  finishLine: {
    type: 'LineString',
    coordinates: [
      [4.618596, 49.868369],
      [4.616961, 49.86522],
    ],
  },
  intermediateLines: [],
  direction: 'any',
};

/** A one-way course with two intermediate lines: east, then north, then west. */
export const island: Course = {
  id: '019b0000-0000-7000-8000-000000000004',
  name: 'Tour de l’île',
  startLine: {
    type: 'LineString',
    coordinates: [
      [4.6, 49.86],
      [4.6, 49.862],
    ],
  },
  intermediateLines: [
    {
      type: 'LineString',
      coordinates: [
        [4.61, 49.86],
        [4.61, 49.862],
      ],
    },
    {
      type: 'LineString',
      coordinates: [
        [4.609, 49.87],
        [4.611, 49.87],
      ],
    },
  ],
  finishLine: {
    type: 'LineString',
    coordinates: [
      [4.6, 49.869],
      [4.6, 49.871],
    ],
  },
  direction: 'one_way',
};

export const vieuxMoulin: Club = {
  id: '019b0000-0000-7000-8000-000000000005',
  name: 'Voile du Vieux Moulin',
  town: 'Les Mazures',
  location: { type: 'Point', coordinates: [4.6035, 49.8745] },
};

/** Far from the areas. */
export const goulet: Club = {
  id: '019b0000-0000-7000-8000-000000000006',
  name: 'Club du Goulet',
  town: 'Brest',
  location: { type: 'Point', coordinates: [-4.4861, 48.3829] },
};

type FakeAnswer = { payload: unknown; status?: number };

/** Replaces `fetch` with an API that answers `payload`, and other answers for the courses and the clubs: none by default. */
export function mockApi(
  payload: unknown,
  status = 200,
  courses: FakeAnswer = { payload: collection() },
  clubs: FakeAnswer = { payload: collection() },
): jest.SpyInstance {
  return jest.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const path = new URL(String(input)).pathname;
    const answers: Record<string, FakeAnswer> = { '/api/courses': courses, '/api/clubs': clubs };
    const answer = answers[path] ?? { payload, status };

    return new Response(JSON.stringify(answer.payload), { status: answer.status ?? 200 });
  });
}

export function collection(...member: unknown[]): unknown {
  return { '@type': 'Collection', totalItems: member.length, member };
}
