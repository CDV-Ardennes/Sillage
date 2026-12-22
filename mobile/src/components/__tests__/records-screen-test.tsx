import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import { RecordsScreen } from '@/components/records-screen';
import { useAuth } from '@/hooks/use-auth';
import { bairon, collection, vieillesForges } from '@/record-areas/__tests__/api-mock';
import { setKeyValue } from '@/sessions/__tests__/sqlite-mock';

jest.mock('@/hooks/use-auth', () => ({ useAuth: jest.fn() }));
jest.mock('expo-sqlite', () => jest.requireActual('@/sessions/__tests__/sqlite-mock').mockSqlite);
jest.mock(
  'expo-sqlite/kv-store',
  () => jest.requireActual('@/sessions/__tests__/sqlite-mock').mockKeyValueStore,
);
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);

const camille = { rank: 1, nickname: 'Camille', speed: 21.43, date: '2026-12-22' };
const dominique = { rank: 2, nickname: 'Dominique', speed: 20.9, date: '2026-12-01' };

/** The queries sent to the rankings, in order. */
let queries: string[];
/** The answer to a query, or null: the network fails. */
let answer: (query: string) => unknown;
let areasStatus: number;

function mockServer(): void {
  jest.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = String(input);
    if (url.endsWith('/api/record_areas')) {
      return new Response(JSON.stringify(collection(bairon, vieillesForges)), {
        status: areasStatus,
      });
    }
    const query = url.split('/api/rankings?')[1];
    queries.push(query);
    const payload = answer(query);
    if (payload === null) {
      throw new TypeError('Network request failed');
    }
    return new Response(JSON.stringify(payload), { status: 200 });
  });
}

function Screen({ isFocused = true, area = null }: { isFocused?: boolean; area?: string | null }) {
  const [areaId, setAreaId] = useState(area);

  return <RecordsScreen isFocused={isFocused} areaId={areaId} onSelectArea={setAreaId} />;
}

async function press(role: 'button' | 'radio', name: string | RegExp): Promise<void> {
  await fireEvent.press(screen.getByRole(role, { name }));
  await act(async () => {});
}

beforeEach(() => {
  process.env.EXPO_PUBLIC_API_URL = 'https://api.example.com';
  queries = [];
  answer = () => ({ '@type': 'Ranking', entries: [camille, dominique], me: dominique });
  areasStatus = 200;
  mockServer();
  setKeyValue('last-boat-type', 'windfoil');
  jest
    .mocked(useAuth)
    .mockReturnValue({ status: 'loggedIn', profile: { id: '019b', nickname: 'Dominique' } });
});

afterEach(() => {
  delete process.env.EXPO_PUBLIC_API_URL;
  jest.restoreAllMocks();
});

describe('RecordsScreen', () => {
  it('starts with the last boat type, over 100 m, everywhere', async () => {
    await render(<Screen />);

    expect(
      await screen.findByLabelText(/^1, Camille\s: 21,4 nœuds, le 22 décembre 2026$/),
    ).toBeOnTheScreen();
    expect(queries).toEqual(['boatType=windfoil&distance=100']);
    expect(screen.getByRole('button', { name: /^Support\s: Windfoil$/ })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /^Zone\s: Partout$/ })).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: '100 m' })).toBeChecked();
  });

  it('shows the own line of the sailor once, in the list', async () => {
    await render(<Screen />);

    expect(await screen.findByLabelText(/^Vous, 2, Dominique/)).toBeOnTheScreen();
    expect(screen.getAllByText('Vous')).toHaveLength(1);
    expect(screen.getAllByText('Dominique')).toHaveLength(1);
  });

  it('shows the own line under the list when the sailor is further down', async () => {
    answer = () => ({ entries: [camille, dominique], me: { ...camille, rank: 132 } });
    await render(<Screen />);

    expect(await screen.findByLabelText(/^Vous, 132, Camille/)).toBeOnTheScreen();
    expect(screen.getByLabelText(/^1, Camille/)).toBeOnTheScreen();
  });

  it.each([null, 'other'])('asks for a boat type when the last one is %p', async (last) => {
    setKeyValue('last-boat-type', last);
    await render(<Screen />);
    await act(async () => {});

    expect(screen.getByText('Choisissez un support pour voir les records.')).toBeOnTheScreen();
    expect(queries).toEqual([]);

    await press('button', /^Support/);
    expect(screen.queryByRole('radio', { name: 'Autre' })).toBeNull();
    await press('radio', 'Kitefoil');
    expect(queries).toEqual(['boatType=kitefoil&distance=100']);
    expect(screen.getByLabelText(/^1, Camille/)).toBeOnTheScreen();
  });

  it('loads the ranking of each choice, and never shows the one of another choice', async () => {
    await render(<Screen />);
    await screen.findByLabelText(/^1, Camille/);

    answer = () => ({ entries: [], me: null });
    await fireEvent.press(screen.getByRole('radio', { name: '1 mille' }));
    expect(screen.queryByText('Camille')).toBeNull();
    expect(await screen.findByText('Aucune vitesse pour ces choix.')).toBeOnTheScreen();
    expect(screen.getByText('Meilleures vitesses sur 1 mille, en nœuds')).toBeOnTheScreen();

    await press('button', /^Zone/);
    await press('radio', 'Lac de Bairon');
    expect(screen.getByRole('button', { name: /^Zone\s: Lac de Bairon$/ })).toBeOnTheScreen();
    expect(queries.slice(1)).toEqual([
      'boatType=windfoil&distance=1852',
      `boatType=windfoil&distance=1852&area=${bairon.id}`,
    ]);
  });

  it('keeps the choice after « Annuler »', async () => {
    await render(<Screen area={bairon.id} />);
    await screen.findByLabelText(/^1, Camille/);

    await press('button', /^Zone/);
    expect(screen.getByRole('radio', { name: 'Lac de Bairon' })).toBeChecked();
    await press('button', 'Annuler');

    expect(screen.getByRole('button', { name: /^Zone\s: Lac de Bairon$/ })).toBeOnTheScreen();
    expect(queries).toHaveLength(1);
  });

  it('says when there is no network, and tries again', async () => {
    answer = () => null;
    await render(<Screen />);
    expect(await screen.findByText(/n’ont pas pu être chargés/)).toBeOnTheScreen();

    answer = () => ({ entries: [camille], me: null });
    await press('button', 'Réessayer');
    expect(screen.getByLabelText(/^1, Camille/)).toBeOnTheScreen();
  });

  it('refuses an answer that is not a ranking', async () => {
    answer = () => ({ entries: [{ ...camille, date: 'yesterday' }], me: null });
    await render(<Screen />);

    expect(await screen.findByText(/n’ont pas pu être chargés/)).toBeOnTheScreen();
  });

  it('can still be used everywhere when the areas are not available', async () => {
    areasStatus = 500;
    await render(<Screen />);
    await screen.findByLabelText(/^1, Camille/);

    await press('button', /^Zone/);
    expect(screen.getByRole('radio', { name: 'Partout' })).toBeChecked();
    areasStatus = 200;
    await press('button', 'Réessayer');
    expect(screen.getByRole('radio', { name: 'Lac de Bairon' })).toBeOnTheScreen();
  });

  it('loads again when the tab comes back, with the boat type of the last session', async () => {
    await render(<Screen />);
    await screen.findByLabelText(/^1, Camille/);
    await screen.rerender(<Screen isFocused={false} />);
    expect(queries).toHaveLength(1);

    setKeyValue('last-boat-type', 'offshore');
    await screen.rerender(<Screen />);
    await act(async () => {});

    expect(queries.at(-1)).toBe('boatType=offshore&distance=100');
  });

  it('needs a login', async () => {
    jest.mocked(useAuth).mockReturnValue({ status: 'disabled' });
    await render(<Screen />);

    expect(
      screen.getByText(/uniquement sur l’application mobile, avec un compte/),
    ).toBeOnTheScreen();
    expect(queries).toEqual([]);
  });
});
