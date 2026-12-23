import { clubPath, fetchClub, fetchClubs, searchClubs, type Club } from '@/clubs/clubs';
import { collection, goulet, mockApi, vieuxMoulin } from '@/record-areas/__tests__/api-mock';

const charleville: Club = {
  ...vieuxMoulin,
  id: '019b0000-0000-7000-8000-000000000007',
  name: 'Écoute et Cœur',
  town: 'Charleville-Mézières',
};
const clubs = [vieuxMoulin, charleville, goulet];

beforeEach(() => {
  process.env.EXPO_PUBLIC_API_URL = 'https://api.example.com';
});

afterEach(() => {
  delete process.env.EXPO_PUBLIC_API_URL;
  jest.restoreAllMocks();
});

describe('searchClubs', () => {
  it.each([
    ['mazures', [vieuxMoulin]],
    ['MOULIN', [vieuxMoulin]],
    ['charleville mezieres', [charleville]],
    ['  Mézières  ', [charleville]],
    ['ecoute', [charleville]],
    ['coeur', [charleville]],
    ['voile mazures', [vieuxMoulin]],
    ['brest mazures', []],
  ])('finds %p by the name or the town', (text, expected) => {
    expect(searchClubs(clubs, text)).toEqual(expected);
  });

  it.each(['', ' ', '-'])('gives every club in alphabetical order for %p', (text) => {
    expect(searchClubs(clubs, text)).toEqual([goulet, charleville, vieuxMoulin]);
  });
});

describe('the clubs of the API', () => {
  it('reads the list', async () => {
    mockApi({}, 200, undefined, { payload: collection(vieuxMoulin, goulet) });

    await expect(fetchClubs()).resolves.toEqual([vieuxMoulin, goulet]);
  });

  it.each([
    { ...goulet, town: null },
    { ...goulet, location: { type: 'Point', coordinates: [] } },
    { ...goulet, location: { type: 'LineString', coordinates: [1, 2] } },
  ])('refuses an unexpected club: %j', async (club) => {
    mockApi({}, 200, undefined, { payload: collection(club) });

    await expect(fetchClubs()).rejects.toThrow('unexpected payload');
  });

  it('gives the whole address of the logo', async () => {
    const { id, name, town } = goulet;
    mockApi({ ...goulet, logo: '/logos/019d', members: 3 });
    await expect(fetchClub(clubPath(id))).resolves.toEqual({
      id,
      name,
      town,
      logoUrl: 'https://api.example.com/logos/019d',
      members: 3,
    });

    mockApi({ ...goulet, logo: null, members: 0 });
    await expect(fetchClub(clubPath(id))).resolves.toMatchObject({ logoUrl: null, members: 0 });

    mockApi({ ...goulet, members: 0 });
    await expect(fetchClub(clubPath(id))).rejects.toThrow('unexpected payload');
  });
});
