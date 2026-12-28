import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import { RecordsScreen } from '@/components/records-screen';
import type { Course } from '@/courses/courses';
import { useAuth } from '@/hooks/use-auth';
import type { RecordsChoice } from '@/hooks/use-requested-records';
import { bairon, classique, collection, vieillesForges } from '@/record-areas/__tests__/api-mock';
import { setKeyValue } from '@/sessions/__tests__/sqlite-mock';
import { setUnits } from '@/units/units';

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

const tour: Course = {
  ...classique,
  id: '019b0000-0000-7000-8000-000000000004',
  name: 'Tour du lac',
  direction: 'round_trip',
};
const alix = {
  rank: 1,
  nickname: 'Alix',
  time: 762_900,
  date: '2026-12-22',
  direction: 'start_to_finish',
};
const sacha = {
  ...alix,
  rank: 2,
  nickname: 'Sacha',
  time: 3_729_000,
  direction: 'finish_to_start',
};

/** The queries sent to the rankings, in order. */
let queries: string[];
/** The answer to a query, or null: the network fails. */
let answer: (query: string) => unknown;
let areasStatus: number;
/** The courses of the API, or null: the network fails. */
let courses: Course[] | null;

function mockServer(): void {
  jest.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = String(input);
    if (url.endsWith('/api/record_areas')) {
      return new Response(JSON.stringify(collection(bairon, vieillesForges)), {
        status: areasStatus,
      });
    }
    if (url.endsWith('/api/courses')) {
      if (courses === null) {
        throw new TypeError('Network request failed');
      }
      return new Response(JSON.stringify(collection(...courses)), { status: 200 });
    }
    const query = url.split(/\/api\/(?:course_)?rankings\?/)[1];
    queries.push(query);
    const payload = answer(query);
    if (payload === null) {
      throw new TypeError('Network request failed');
    }
    return new Response(JSON.stringify(payload), { status: 200 });
  });
}

type ScreenProps = { isFocused?: boolean } & Partial<RecordsChoice>;

function Screen({ isFocused = true, ...requested }: ScreenProps) {
  const [choice, setChoice] = useState<RecordsChoice>({
    view: 'speed',
    areaId: null,
    courseId: null,
    ...requested,
  });

  return (
    <RecordsScreen
      isFocused={isFocused}
      choice={choice}
      onChange={(change) => setChoice((previous) => ({ ...previous, ...change }))}
    />
  );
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
  courses = [classique, tour];
  mockServer();
  setKeyValue('last-boat-type', 'windfoil');
  jest.mocked(useAuth).mockReturnValue({
    status: 'loggedIn',
    profile: { id: '019b', nickname: 'Dominique', club: null },
  });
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

  it('shows the same ranking in km/h', async () => {
    await act(() => setUnits('metric'));
    await render(<Screen />);

    const lines = await screen.findAllByLabelText(/kilomètres par heure, le/);
    expect(lines[0]).toHaveAccessibleName(/^1, Camille\s: 39,7 kilomètres/);
    expect(lines[1]).toHaveAccessibleName(/^Vous, 2, Dominique\s: 38,7 kilomètres/);
    expect(screen.getByText(/^Meilleures vitesses sur 100\s?m, en km\/h$/)).toHaveAccessibleName(
      /en kilomètres par heure$/,
    );
    expect(screen.queryByLabelText(/nœuds/)).toBeNull();
    await act(() => setUnits('nautical'));
  });

  it('shows the own line of the sailor once, in the list', async () => {
    await render(<Screen />);

    expect(await screen.findByLabelText(/^Vous, 2, Dominique/)).toBeOnTheScreen();
    expect(screen.getAllByText('Vous')).toHaveLength(1);
    expect(screen.getAllByText('Dominique')).toHaveLength(1);
  });

  it('shows the club under the nickname, and nothing without a club', async () => {
    answer = () => ({
      entries: [
        { ...camille, club: 'Voile du Vieux Moulin' },
        { ...dominique, club: null },
      ],
      me: null,
    });
    await render(<Screen />);

    expect(
      await screen.findByLabelText(/^1, Camille, Voile du Vieux Moulin\s: 21,4 nœuds/),
    ).toBeOnTheScreen();
    expect(screen.getByText('Voile du Vieux Moulin')).toBeOnTheScreen();
    expect(screen.getByLabelText(/^2, Dominique\s: 20,9 nœuds/)).toBeOnTheScreen();

    answer = () => ({ entries: [{ ...alix, club: 'Club du Goulet' }], me: null });
    await press('radio', 'Parcours');
    expect(await screen.findByLabelText(/^1, Alix, Club du Goulet\s: /)).toBeOnTheScreen();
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
    expect(await screen.findByText('Aucune vitesse pour cette sélection.')).toBeOnTheScreen();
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
    await render(<Screen areaId={bairon.id} />);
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

describe('the records of the courses', () => {
  beforeEach(() => {
    answer = () => ({ '@type': 'CourseRanking', entries: [alix, sacha], me: sacha });
  });

  it('start with the first course and the last boat type, with the direction sailed', async () => {
    answer = () => ({ entries: [camille], me: null });
    await render(<Screen />);
    await screen.findByLabelText(/^1, Camille/);

    answer = () => ({ entries: [alix, sacha], me: sacha });
    await press('radio', 'Parcours');

    expect(
      await screen.findByLabelText(/^1, Alix\s: 12:42, le 22 décembre 2026, De Départ à Arrivée$/),
    ).toBeOnTheScreen();
    expect(
      screen.getByLabelText(/^Vous, 2, Sacha\s: 1:02:09, .*, D’Arrivée à Départ$/),
    ).toBeOnTheScreen();
    expect(screen.getByText(/^Sens libre\s: meilleurs temps$/)).toBeOnTheScreen();
    expect(queries.at(-1)).toBe(`course=${classique.id}&boatType=windfoil`);
    expect(screen.queryByRole('radio', { name: '100 m' })).toBeNull();
  });

  it('change with the course and the boat type', async () => {
    await render(<Screen view="course" />);
    await screen.findByLabelText(/^1, Alix/);

    await press('button', /^Parcours/);
    expect(screen.getByRole('radio', { name: 'Classique du Lac' })).toBeChecked();
    await press('radio', 'Tour du lac');
    // The direction says nothing on a round trip.
    expect(screen.getByLabelText(/^1, Alix\s: 12:42, le 22 décembre 2026$/)).toBeOnTheScreen();

    answer = () => ({ entries: [], me: null });
    await press('button', /^Support/);
    await press('radio', 'Kitefoil');
    expect(screen.getByText('Aucun temps pour cette sélection.')).toBeOnTheScreen();
    expect(queries.slice(1)).toEqual([
      `course=${tour.id}&boatType=windfoil`,
      `course=${tour.id}&boatType=kitefoil`,
    ]);

    // The boat type is the one of the two views.
    await press('radio', 'Vitesse');
    expect(screen.getByRole('button', { name: /^Support\s: Kitefoil$/ })).toBeOnTheScreen();
  });

  it('open on the course of the map', async () => {
    await render(<Screen view="course" courseId={tour.id} />);
    await screen.findByLabelText(/^1, Alix/);

    expect(queries).toEqual([`course=${tour.id}&boatType=windfoil`]);
  });

  it('ask for a boat type', async () => {
    setKeyValue('last-boat-type', null);
    await render(<Screen view="course" />);

    expect(
      await screen.findByText('Choisissez un support pour voir les records.'),
    ).toBeOnTheScreen();
    expect(queries).toEqual([]);
  });

  it('say when there is no course', async () => {
    courses = [];
    await render(<Screen view="course" />);

    expect(await screen.findByText('Aucun parcours pour le moment.')).toBeOnTheScreen();
  });

  it('say when there is no network, and try again', async () => {
    courses = null;
    await render(<Screen view="course" />);
    expect(await screen.findByText('Les parcours ne sont pas disponibles.')).toBeOnTheScreen();

    courses = [classique];
    answer = () => null;
    await press('button', 'Réessayer');
    expect(screen.getByText(/n’ont pas pu être chargés/)).toBeOnTheScreen();

    answer = () => ({ entries: [alix], me: null });
    await press('button', 'Réessayer');
    expect(screen.getByLabelText(/^1, Alix/)).toBeOnTheScreen();
  });

  it('refuse an answer that is not a ranking', async () => {
    answer = () => ({ entries: [{ ...alix, direction: 'north' }], me: null });
    await render(<Screen view="course" />);

    expect(await screen.findByText(/n’ont pas pu être chargés/)).toBeOnTheScreen();
  });
});
