import { fetchCourses, toCourseFeatures } from '@/courses/courses';
import { classique, collection, island, mockApi } from '@/record-areas/__tests__/api-mock';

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

  it('reads the intermediate lines', async () => {
    mockApi({}, 500, { payload: collection(island) });

    await expect(fetchCourses()).resolves.toEqual([island]);
  });

  it('has no intermediate lines with a former API', async () => {
    const { intermediateLines, ...former } = classique;
    mockApi({}, 500, { payload: collection(former) });

    expect(intermediateLines).toEqual([]);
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
    [
      'an intermediate line of one point',
      { ...classique, intermediateLines: [{ type: 'LineString', coordinates: [[4, 49]] }] },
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
      {
        type: 'Feature',
        geometry: startLine,
        properties: { id, isIntermediate: false, kind: 'line' },
      },
      {
        type: 'Feature',
        geometry: finishLine,
        properties: { id, isIntermediate: false, kind: 'line' },
      },
      {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [4.591939, 49.873891] },
        properties: { id, isIntermediate: false, kind: 'name', name: 'Départ' },
      },
      {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [4.618596, 49.868369] },
        properties: { id, isIntermediate: false, kind: 'name', name: 'Arrivée' },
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
      isIntermediate: false,
      kind: 'arrow',
      bearing: expect.closeTo(107.2, 1),
    });
    expect(arrows[1].properties).toEqual(arrows[0].properties);
  });

  it('numbers the intermediate lines, and points each arrow to the next line', () => {
    const { features } = toCourseFeatures([island], names);
    const values = (kind: string) =>
      features
        .map(({ properties }) => properties)
        .filter((properties) => properties.kind === kind)
        .map((properties) => [
          'name' in properties ? properties.name : null,
          // Never -0.
          'bearing' in properties ? Math.round(properties.bearing) + 0 : null,
          properties.isIntermediate,
        ]);

    expect(values('name')).toEqual([
      ['Départ', null, false],
      ['1', null, true],
      ['2', null, true],
      ['Arrivée', null, false],
    ]);
    // East, north, west, then west again for the finish line.
    expect(values('arrow')).toEqual([
      [null, 90, false],
      [null, 0, true],
      [null, -90, true],
      [null, -90, false],
    ]);
  });
});
