import { fetchCourses, toCourseFeatures } from '@/courses/courses';
import { classique, collection, mockApi } from '@/record-areas/__tests__/api-mock';

beforeEach(() => {
  process.env.EXPO_PUBLIC_API_URL = 'https://api.example.com';
});

afterEach(() => {
  delete process.env.EXPO_PUBLIC_API_URL;
  jest.restoreAllMocks();
});

describe('fetchCourses', () => {
  it('reads the courses of the collection', async () => {
    mockApi({}, 500, { payload: collection(classique) });

    await expect(fetchCourses()).resolves.toEqual([classique]);
  });

  it.each([
    ['a course without a name', { ...classique, name: undefined }],
    ['an unknown direction', { ...classique, direction: 'north' }],
    ['another geometry', { ...classique, startLine: { type: 'Point', coordinates: [4, 49] } }],
    [
      'a line of one point',
      { ...classique, finishLine: { type: 'LineString', coordinates: [[4, 49]] } },
    ],
  ])('refuses %s', async (_case, course) => {
    mockApi({}, 500, { payload: collection(course) });

    await expect(fetchCourses()).rejects.toThrow('unexpected payload');
  });
});

describe('toCourseFeatures', () => {
  const names = { start: 'Départ', finish: 'Arrivée' };

  it('gives the two lines, with their names at their north end', () => {
    const { id, startLine, finishLine } = classique;

    expect(toCourseFeatures([classique], names).features).toEqual([
      { type: 'Feature', geometry: startLine, properties: { id, kind: 'line' } },
      { type: 'Feature', geometry: finishLine, properties: { id, kind: 'line' } },
      {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [4.591939, 49.873891] },
        properties: { id, kind: 'name', name: 'Départ' },
      },
      {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [4.618596, 49.868369] },
        properties: { id, kind: 'name', name: 'Arrivée' },
      },
    ]);
  });

  it('adds an arrow on each line of a one-way course, towards the finish line', () => {
    const arrows = toCourseFeatures([{ ...classique, direction: 'one_way' }], names).features.slice(
      4,
    );

    expect(arrows).toHaveLength(2);
    expect(arrows[0].geometry.coordinates).toEqual([
      expect.closeTo(4.591021, 6),
      expect.closeTo(49.8721215, 6),
    ]);
    // East, a little to the south.
    expect(arrows[0].properties).toEqual({
      id: classique.id,
      kind: 'arrow',
      bearing: expect.closeTo(107.2, 1),
    });
    expect(arrows[1].properties).toEqual(arrows[0].properties);
  });
});
