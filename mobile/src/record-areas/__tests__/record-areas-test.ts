import { boundsOf, fetchRecordAreas, toFeatureCollection } from '@/record-areas/record-areas';

import { bairon, collection, mockApi, vieillesForges } from './api-mock';

beforeEach(() => {
  process.env.EXPO_PUBLIC_API_URL = 'https://api.example.com/';
});

afterEach(() => {
  delete process.env.EXPO_PUBLIC_API_URL;
  jest.restoreAllMocks();
});

describe('fetchRecordAreas', () => {
  it('reads the areas of the collection in JSON-LD', async () => {
    const fetch = mockApi(collection(bairon, vieillesForges));

    await expect(fetchRecordAreas()).resolves.toEqual([bairon, vieillesForges]);
    expect(fetch).toHaveBeenCalledWith(
      'https://api.example.com/api/record_areas',
      expect.objectContaining({ headers: { Accept: 'application/ld+json' } }),
    );
  });

  it('fails without the URL of the API', async () => {
    delete process.env.EXPO_PUBLIC_API_URL;
    const fetch = mockApi(collection());

    await expect(fetchRecordAreas()).rejects.toThrow('EXPO_PUBLIC_API_URL is not set');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('fails on an HTTP error', async () => {
    mockApi({}, 500);

    await expect(fetchRecordAreas()).rejects.toThrow('GET /api/record_areas answered 500');
  });

  it.each([
    ['no collection', {}],
    ['an area without a name', collection({ ...bairon, name: undefined })],
    [
      'another geometry',
      collection({ ...bairon, polygon: { type: 'Point', coordinates: [4, 49] } }),
    ],
    [
      'coordinates that are not numbers',
      collection({ ...bairon, polygon: { type: 'Polygon', coordinates: [[['4', '49']]] } }),
    ],
  ])('refuses %s', async (_case, payload) => {
    mockApi(payload);

    await expect(fetchRecordAreas()).rejects.toThrow('unexpected payload');
  });
});

describe('toFeatureCollection', () => {
  it('gives the id of the area to each polygon', () => {
    expect(toFeatureCollection([bairon])).toEqual({
      type: 'FeatureCollection',
      features: [{ type: 'Feature', geometry: bairon.polygon, properties: { id: bairon.id } }],
    });
  });
});

describe('boundsOf', () => {
  it('covers every area', () => {
    expect(boundsOf([bairon, vieillesForges])).toEqual([4.58, 49.52, 4.79, 49.87]);
  });

  it('has no bounds without areas', () => {
    expect(boundsOf([])).toBeNull();
  });
});
