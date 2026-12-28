import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { rememberLogin, resetServers, servers, violation } from '@/auth/__tests__/coupee-mock';
import { logOut, restoreAuth } from '@/auth/session';
import { ClubScreen } from '@/components/club-screen';
import { ClubsScreen } from '@/components/clubs-screen';
import { bairon, collection, goulet, vieuxMoulin } from '@/record-areas/__tests__/api-mock';
import { setKeyValue } from '@/sessions/__tests__/sqlite-mock';
import { resetLocationMock } from '@/speed/__tests__/location-mock';
import { setUnits } from '@/units/units';

jest.mock(
  'expo-secure-store',
  () => jest.requireActual('@/auth/__tests__/coupee-mock').mockSecureStore,
);
jest.mock(
  'expo-web-browser',
  () => jest.requireActual('@/auth/__tests__/coupee-mock').mockWebBrowser,
);
jest.mock('expo-crypto', () => jest.requireActual('@/auth/__tests__/coupee-mock').mockCrypto);
jest.mock(
  'expo-location',
  () => jest.requireActual('@/speed/__tests__/location-mock').mockLocation,
);
jest.mock(
  'expo-task-manager',
  () => jest.requireActual('@/speed/__tests__/location-mock').mockTaskManager,
);
jest.mock('expo-image', () => {
  const { View } = jest.requireActual('react-native');
  const { createElement } = jest.requireActual('react');
  return { Image: (props: object) => createElement(View, { ...props, testID: 'image' }) };
});
jest.mock('expo-sqlite', () => jest.requireActual('@/sessions/__tests__/sqlite-mock').mockSqlite);
jest.mock(
  'expo-sqlite/kv-store',
  () => jest.requireActual('@/sessions/__tests__/sqlite-mock').mockKeyValueStore,
);
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);

const LOGO = 'https://api.example.com/logos/019d';
const onBack = jest.fn();
const onOpenClub = jest.fn();

/** Null: the network fails. */
let clubs: unknown[] | null;
let logo: string | null;
/** The queries sent to the rankings, in order. */
let queries: string[];

/** The clubs, their rankings and the areas. The other requests go to the servers of coupee-mock. */
function mockClubs(): void {
  const fetch = jest.mocked(globalThis.fetch);
  const answerOthers = fetch.getMockImplementation();
  fetch.mockImplementation(async (input, init) => {
    const { pathname, search } = new URL(String(input));
    const isMember = servers.club === vieuxMoulin.id;
    switch (pathname) {
      case '/api/clubs':
      case '/api/record_areas':
        if (clubs === null) {
          throw new TypeError('Network request failed');
        }
        return Response.json(collection(...(pathname === '/api/clubs' ? clubs : [bairon])));
      case `/api/clubs/${vieuxMoulin.id}`:
        if (clubs === null) {
          return new Response('{}', { status: 404 });
        }
        return Response.json({ ...vieuxMoulin, logo, members: isMember ? 13 : 12 });
      case '/api/rankings': {
        queries.push(search);
        const camille = {
          rank: 1,
          nickname: 'Camille',
          speed: 21.43,
          date: '2026-12-22',
          club: 'Voile du Vieux Moulin',
        };
        return Response.json({
          entries: isMember ? [camille] : [],
          me: isMember ? camille : null,
        });
      }
      default:
        return answerOthers?.(input, init) ?? new Response(null, { status: 500 });
    }
  });
}

async function press(name: string): Promise<void> {
  await fireEvent.press(await screen.findByRole('button', { name }));
  await act(async () => {});
}

/** The page of the club « Voile du Vieux Moulin », for a sailor who is in another club or in none. */
async function open(club: string | null): Promise<void> {
  rememberLogin('Camille');
  servers.club = club;
  await restoreAuth();
  await render(<ClubScreen id={vieuxMoulin.id} onBack={onBack} />);
}

beforeEach(() => {
  resetLocationMock();
  resetServers();
  clubs = [vieuxMoulin, goulet];
  logo = '/logos/019d';
  queries = [];
  setKeyValue('last-boat-type', 'windfoil');
  mockClubs();
});

afterEach(async () => {
  servers.isOnline = true;
  await act(() => logOut());
  jest.restoreAllMocks();
  jest.clearAllMocks();
  delete process.env.EXPO_PUBLIC_API_URL;
});

describe('ClubsScreen', () => {
  it('lists every club, then those of the search, and opens one', async () => {
    await render(<ClubsScreen onBack={onBack} onOpenClub={onOpenClub} />);
    expect(await screen.findByText('Club du Goulet')).toBeOnTheScreen();
    expect(screen.getByText('Voile du Vieux Moulin')).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByLabelText('Nom ou commune'), 'mazures');
    expect(screen.queryByText('Club du Goulet')).toBeNull();
    await press('Voile du Vieux Moulin, Les Mazures');
    expect(onOpenClub).toHaveBeenCalledWith(vieuxMoulin.id);

    await fireEvent.changeText(screen.getByLabelText('Nom ou commune'), 'marseille');
    expect(screen.getByText('Aucun club ne correspond à cette recherche.')).toBeOnTheScreen();

    await press('Retour');
    expect(onBack).toHaveBeenCalled();
  });

  it('says when there is no club', async () => {
    clubs = [];
    await render(<ClubsScreen onBack={onBack} onOpenClub={onOpenClub} />);

    expect(await screen.findByText('Aucun club pour le moment.')).toBeOnTheScreen();
  });

  it('can load the clubs again after a failure', async () => {
    clubs = null;
    await render(<ClubsScreen onBack={onBack} onOpenClub={onOpenClub} />);
    expect(await screen.findByRole('alert')).toHaveTextContent(/n’ont pas pu être chargés/);

    clubs = [goulet];
    await press('Réessayer');
    expect(await screen.findByText('Club du Goulet')).toBeOnTheScreen();
  });
});

describe('ClubScreen', () => {
  it('joins the club, which updates its members and its rankings, then leaves it', async () => {
    await open(null);
    expect(await screen.findByText('Les Mazures')).toBeOnTheScreen();
    expect(screen.getByText(/^Membres\s: 12$/)).toBeOnTheScreen();
    expect(await screen.findByText('Aucune vitesse pour cette sélection.')).toBeOnTheScreen();
    expect(queries).toEqual([`?boatType=windfoil&distance=100&club=${vieuxMoulin.id}`]);

    // Without a former club, there is nothing to confirm.
    await press('Rejoindre');
    expect(servers.club).toBe(vieuxMoulin.id);
    expect(await screen.findByText(/^Membres\s: 13$/)).toBeOnTheScreen();
    // The page doesn't repeat its club on the lines.
    expect(await screen.findByLabelText(/^Vous, 1, Camille\s: 21,4 nœuds/)).toBeOnTheScreen();
    await act(() => setUnits('metric'));
    expect(screen.getByLabelText(/^Vous, 1, Camille\s: 39,7 kilomètres/)).toBeOnTheScreen();
    await act(() => setUnits('nautical'));
    expect(screen.getAllByText('Voile du Vieux Moulin')).toHaveLength(1);

    await press('Quitter le club');
    expect(servers.club).toBeNull();
    expect(await screen.findByText(/^Membres\s: 12$/)).toBeOnTheScreen();
    expect(screen.queryByText('Camille')).toBeNull();
    expect(screen.getByRole('button', { name: 'Rejoindre' })).toBeOnTheScreen();
  });

  it('replaces another club after a confirmation only', async () => {
    await open(goulet.id);
    await press('Rejoindre');
    expect(screen.getByText(/Vous êtes membre de «\sClub 019b0000/)).toBeOnTheScreen();
    await press('Annuler');
    expect(servers.club).toBe(goulet.id);

    await press('Rejoindre');
    await press('Changer de club');
    expect(servers.club).toBe(vieuxMoulin.id);
    expect(await screen.findByRole('button', { name: 'Quitter le club' })).toBeOnTheScreen();
  });

  it('shows the message of the API when the club was deleted, and a text without network', async () => {
    await open(null);
    await screen.findByText('Les Mazures');
    servers.apiAnswers = [violation('Ce club n’existe plus.')];
    await press('Rejoindre');
    expect(await screen.findByRole('alert')).toHaveTextContent('Ce club n’existe plus.');

    servers.isOnline = false;
    await press('Rejoindre');
    expect(await screen.findByRole('alert')).toHaveTextContent(/Vérifiez votre réseau/);
    expect(servers.club).toBeNull();
  });

  it('shows the logo, and nothing in its place without one', async () => {
    await open(null);
    await screen.findByText('Les Mazures');
    const sources = () => screen.queryAllByTestId('image', { includeHiddenElements: true });
    expect(sources().map(({ props }) => props.source?.uri)).toContain(LOGO);
    await screen.unmount();

    logo = null;
    await render(<ClubScreen id={vieuxMoulin.id} onBack={onBack} />);
    await screen.findByText('Les Mazures');
    expect(sources().every(({ props }) => props.source?.uri === undefined)).toBe(true);
  });

  it('has the same choices as the records', async () => {
    await open(null);
    await screen.findByText('Les Mazures');
    await fireEvent.press(screen.getByRole('radio', { name: '500 m' }));
    await fireEvent.press(screen.getByRole('button', { name: /^Zone/ }));
    await fireEvent.press(await screen.findByRole('radio', { name: 'Lac de Bairon' }));
    await act(async () => {});

    expect(queries.at(-1)).toBe(
      `?boatType=windfoil&distance=500&area=${bairon.id}&club=${vieuxMoulin.id}`,
    );
  });

  it('can load the page again after a failure', async () => {
    clubs = null;
    await open(null);
    expect(await screen.findByRole('alert')).toHaveTextContent(/n’a pas pu être chargé/);

    clubs = [vieuxMoulin];
    await press('Réessayer');
    expect(await screen.findByText('Les Mazures')).toBeOnTheScreen();
    await press('Retour');
    expect(onBack).toHaveBeenCalled();
  });
});
