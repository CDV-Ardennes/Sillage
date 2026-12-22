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

/** Replaces `fetch` with an API that answers `payload`. */
export function mockApi(payload: unknown, status = 200): jest.SpyInstance {
  return jest
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async () => new Response(JSON.stringify(payload), { status }));
}

export function collection(...member: unknown[]): unknown {
  return { '@type': 'Collection', totalItems: member.length, member };
}
