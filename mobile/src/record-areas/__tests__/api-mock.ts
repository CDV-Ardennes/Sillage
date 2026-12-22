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
  direction: 'any',
};

/** Replaces `fetch` with an API that answers `payload`, and `courses` for the courses: none by default. */
export function mockApi(
  payload: unknown,
  status = 200,
  courses: { payload: unknown; status?: number } = { payload: collection() },
): jest.SpyInstance {
  return jest
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async (input) =>
      String(input).endsWith('/api/courses')
        ? new Response(JSON.stringify(courses.payload), { status: courses.status ?? 200 })
        : new Response(JSON.stringify(payload), { status }),
    );
}

export function collection(...member: unknown[]): unknown {
  return { '@type': 'Collection', totalItems: member.length, member };
}
