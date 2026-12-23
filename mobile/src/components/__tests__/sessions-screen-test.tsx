import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { SessionsScreen, SessionsView } from '@/components/sessions-screen';
import { collection, mockApi } from '@/record-areas/__tests__/api-mock';
import { failSqlite } from '@/sessions/__tests__/sqlite-mock';
import { getDatabase } from '@/sessions/database';
import { getSavedSessions, markUploaded, saveSession } from '@/sessions/storage';
import type { SavedSession } from '@/sessions/types';
import { setUnits } from '@/units/units';

jest.mock('expo-sqlite', () => jest.requireActual('@/sessions/__tests__/sqlite-mock').mockSqlite);
jest.mock(
  'expo-sqlite/kv-store',
  () => jest.requireActual('@/sessions/__tests__/sqlite-mock').mockKeyValueStore,
);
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

const startedAt = new Date(2026, 11, 22, 14, 5).getTime();
const session: SavedSession = {
  id: '019b',
  profileId: null,
  boatType: 'dinghy_single',
  startedAt,
  endedAt: startedAt + 3_729_000,
  bests: { 100: 12.34, 500: 10.5, 1000: 9.96, 1852: null },
  isUploaded: false,
  isRanked: true,
  source: 'phone',
  device: null,
};

describe('SessionsView', () => {
  it('shows the date, the boat type, the duration and the bests of each session', async () => {
    const other: SavedSession = { ...session, id: '019a', boatType: 'other' };
    await render(
      <SessionsView saved={{ status: 'ready', sessions: [session, other] }} isSupported />,
    );

    expect(screen.getAllByText(/^22 décembre 2026\D+14:05$/)).toHaveLength(2);
    expect(screen.getByText('Dériveur solitaire')).toBeOnTheScreen();
    expect(screen.getByText('Autre')).toBeOnTheScreen();
    expect(screen.getAllByLabelText('Durée 1:02:09')).toHaveLength(2);
    expect(screen.getAllByLabelText(/sur 100\s?m\s?: 12,3 nœuds/)[0]).toBeOnTheScreen();
    expect(screen.getAllByLabelText(/sur 1\s?000\s?m\s?: 10,0 nœuds/)[0]).toBeOnTheScreen();
    expect(screen.getAllByLabelText(/mille\s?: distance non atteinte/)[0]).toBeOnTheScreen();
  });

  it('shows the bests in km/h', async () => {
    await act(() => setUnits('metric'));
    await render(<SessionsView saved={{ status: 'ready', sessions: [session] }} isSupported />);

    expect(screen.getByText('Meilleures vitesses, en km/h')).toHaveAccessibleName(
      'Meilleures vitesses, en kilomètres par heure',
    );
    expect(
      screen.getAllByLabelText(/sur 100\s?m\s?: 22,9 kilomètres par heure$/)[0],
    ).toBeOnTheScreen();
    expect(screen.queryByLabelText(/nœuds/)).toBeNull();
    await act(() => setUnits('nautical'));
  });

  it('says if the API has each session of a sailor', async () => {
    const sent: SavedSession = { ...session, profileId: 'camille', isUploaded: true };
    const waiting: SavedSession = { ...sent, id: '019a', isUploaded: false };
    await render(
      <SessionsView saved={{ status: 'ready', sessions: [sent, waiting] }} isSupported />,
    );

    expect(screen.getAllByText('Envoyée')).toHaveLength(1);
    expect(screen.getAllByText('En attente d’envoi')).toHaveLength(1);
  });

  it('says nothing of the API without login', async () => {
    await render(<SessionsView saved={{ status: 'ready', sessions: [session] }} isSupported />);

    expect(screen.queryByText('En attente d’envoi')).toBeNull();
  });

  it('explains an empty list', async () => {
    await render(<SessionsView saved={{ status: 'ready', sessions: [] }} isSupported />);

    expect(screen.getByText('Aucune session enregistrée')).toBeOnTheScreen();
  });

  it('says when the sessions cannot be read', async () => {
    await render(<SessionsView saved={{ status: 'error' }} isSupported />);

    expect(screen.getByText(/n’ont pas pu être lues/)).toBeOnTheScreen();
  });

  it('needs the mobile app', async () => {
    await render(<SessionsView saved={{ status: 'ready', sessions: [] }} isSupported={false} />);

    expect(
      screen.getByText('Sessions disponibles uniquement sur l’application mobile.'),
    ).toBeOnTheScreen();
  });
});

describe('the rankings', () => {
  const sent: SavedSession = { ...session, profileId: 'camille', isUploaded: true };
  const button = /^Retirer des records la session/;

  it('have no action for a session that cannot be in them', async () => {
    const none = { 100: null, 500: null, 1000: null, 1852: null };
    await render(
      <SessionsView
        saved={{
          status: 'ready',
          sessions: [
            { ...sent, id: '1', isUploaded: false },
            { ...sent, id: '2', boatType: 'other' },
            { ...sent, id: '3', bests: none },
          ],
        }}
        isSupported
      />,
    );

    expect(screen.queryByRole('button', { name: button })).toBeNull();
  });

  it('lose a session, then get it back', async () => {
    process.env.EXPO_PUBLIC_API_URL = 'https://api.example.com';
    // The screen of a build without login lists the sessions without a sailor.
    saveSession({ ...session }, [
      { timestamp: startedAt, latitude: 49.77, longitude: 4.72, speed: 5, accuracy: 4 },
    ]);
    const read = () => {
      const saved = getSavedSessions(null);
      return saved.status === 'ready' ? saved.sessions[0] : null;
    };
    const id = read()?.id ?? '';
    markUploaded(id);
    await render(<SessionsScreen />);

    const fetch = mockApi({}, 500);
    await fireEvent.press(screen.getByRole('button', { name: button }));
    expect(await screen.findByText(/L’opération a échoué/)).toBeOnTheScreen();
    expect(read()?.isRanked).toBe(true);

    fetch.mockRestore();
    const patch = mockApi({});
    await fireEvent.press(screen.getByRole('button', { name: button }));
    await act(async () => {});
    expect(read()?.isRanked).toBe(false);
    expect(screen.queryByText(/L’opération a échoué/)).toBeNull();
    expect(patch).toHaveBeenCalledWith(
      `https://api.example.com/api/speed_sessions/${id}`,
      expect.objectContaining({ method: 'PATCH', body: '{"ranked":false}' }),
    );

    await fireEvent.press(
      screen.getByRole('button', { name: /^Remettre dans les records la session/ }),
    );
    await act(async () => {});
    expect(read()?.isRanked).toBe(true);
    jest.restoreAllMocks();
    delete process.env.EXPO_PUBLIC_API_URL;
  });

  it('are written in the state of the session', async () => {
    await render(
      <SessionsView
        saved={{ status: 'ready', sessions: [{ ...sent, isRanked: false }] }}
        isSupported
      />,
    );

    expect(screen.getByText('Envoyée, retirée des records')).toBeOnTheScreen();
    expect(screen.getByText('Remettre dans les records')).toBeOnTheScreen();
  });
});

describe('the deletion', () => {
  const ask = /^Supprimer la session du 22 décembre 2026/;
  const confirm = /^Supprimer définitivement la session du 22 décembre 2026/;
  const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));
  const count = () => {
    const saved = getSavedSessions(null);
    return saved.status === 'ready' ? saved.sessions.length : null;
  };

  beforeEach(async () => {
    getDatabase().runSync('DELETE FROM speed_session');
    saveSession(session, [
      { timestamp: startedAt, latitude: 49.77, longitude: 4.72, speed: 5, accuracy: 4 },
    ]);
    await render(<SessionsScreen />);
  });

  afterEach(() => failSqlite(null));

  it('asks for a confirmation, then removes the session at once', async () => {
    await press(ask);
    expect(
      screen.getByText('Cette session, son tracé et ses temps seront supprimés définitivement.'),
    ).toBeOnTheScreen();
    expect(count()).toBe(1);

    await press(confirm);
    expect(count()).toBe(0);
    expect(screen.getByText('Aucune session enregistrée')).toBeOnTheScreen();
  });

  it('changes nothing when the sailor cancels', async () => {
    await press(ask);
    await press('Annuler');

    expect(count()).toBe(1);
    expect(screen.queryByText(/seront supprimés/)).toBeNull();
    expect(screen.getByRole('button', { name: ask })).toBeOnTheScreen();
  });

  it('says when the phone cannot delete the session', async () => {
    failSqlite('DELETE FROM speed_session');
    await press(ask);
    await press(confirm);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'La session n’a pas pu être supprimée. Réessayez.',
    );
    expect(count()).toBe(1);

    failSqlite(null);
    await press(confirm);
    expect(count()).toBe(0);
  });
});

it.each([
  { source: 'phone', isUploaded: false },
  { source: 'file', isUploaded: true },
  { source: 'garmin', isUploaded: true },
] as const)('a session can be deleted: $source, sent: $isUploaded', async (changes) => {
  await render(
    <SessionsView
      saved={{ status: 'ready', sessions: [{ ...session, profileId: 'camille', ...changes }] }}
      isSupported
    />,
  );

  expect(screen.getByText('Supprimer')).toBeOnTheScreen();
});

describe('the times on the courses', () => {
  const lake = { courseId: 'lake', courseName: 'Classique du Lac', time: 762_900, splits: [] };
  const save = (start: number) =>
    saveSession({ ...session, startedAt: start }, [
      { timestamp: start, latitude: 49.77, longitude: 4.72, speed: 5, accuracy: 4 },
    ]);
  const read = () => {
    const saved = getSavedSessions(null);
    return saved.status === 'ready' ? saved.sessions : [];
  };

  beforeEach(() => {
    process.env.EXPO_PUBLIC_API_URL = 'https://api.example.com';
    getDatabase().runSync('DELETE FROM speed_session');
  });

  afterEach(() => {
    jest.restoreAllMocks();
    delete process.env.EXPO_PUBLIC_API_URL;
  });

  it('are in their session, and let it be taken out of the records', async () => {
    const none = { 100: null, 500: null, 1000: null, 1852: null };
    const sent: SavedSession = { ...session, profileId: 'camille', isUploaded: true, bests: none };
    await render(
      <SessionsView
        saved={{ status: 'ready', sessions: [sent, { ...sent, id: '019a' }] }}
        isSupported
        courseTimes={[
          { ...lake, sessionId: sent.id },
          { ...lake, courseId: 'tour', courseName: 'Tour du lac', sessionId: sent.id },
        ]}
      />,
    );

    expect(screen.getAllByLabelText(/^Classique du Lac\s: 12:42$/)[0]).toBeOnTheScreen();
    expect(screen.getAllByText('Classique du Lac')).toHaveLength(1);
    expect(screen.getAllByText('Tour du lac')).toHaveLength(1);
    expect(screen.getAllByText('Retirer des records')).toHaveLength(1);
  });

  it('have the split times under them, in the order sailed', async () => {
    const splits = [
      { line: '1', time: 250_400 },
      { line: 'finish', time: 515_000 },
      { line: '1', time: 700_000 },
    ];
    await render(
      <SessionsView
        saved={{ status: 'ready', sessions: [session] }}
        isSupported
        courseTimes={[{ ...lake, splits, sessionId: session.id }]}
      />,
    );

    expect(screen.getAllByText(/\s: \d+:\d\d$/).map(({ props }) => props.children)).toEqual([
      '1\u00a0: 4:10',
      'Arrivée\u00a0: 8:35',
      '1\u00a0: 11:40',
    ]);
    expect(
      screen.getAllByLabelText(
        /^Classique du Lac\s: 12:42, 1\s: 4:10, Arrivée\s: 8:35, 1\s: 11:40$/,
      )[0],
    ).toBeOnTheScreen();
  });

  it('are read from a former API, without split times', async () => {
    save(startedAt);
    const [sent] = read();
    const { splits, ...former } = lake;
    mockApi(collection({ ...former, sessionId: sent.id }));
    await render(<SessionsScreen />);

    await act(async () => markUploaded(sent.id));

    expect(splits).toEqual([]);
    expect(await screen.findByText('Classique du Lac')).toBeOnTheScreen();
  });

  it('are loaded once a session is sent, and after each other one', async () => {
    save(startedAt);
    save(startedAt + 86_400_000);
    const [second, first] = read();
    const fetch = mockApi(collection({ ...lake, sessionId: first.id }));
    await render(<SessionsScreen />);
    expect(fetch).not.toHaveBeenCalled();

    await act(async () => markUploaded(first.id));
    expect(await screen.findByText('Classique du Lac')).toBeOnTheScreen();
    expect(fetch).toHaveBeenCalledTimes(1);

    mockApi(collection({ ...lake, sessionId: first.id }, { ...lake, sessionId: second.id }));
    await act(async () => markUploaded(second.id));
    expect(screen.getAllByText('Classique du Lac')).toHaveLength(2);
  });

  it('need the network, unlike the sessions', async () => {
    save(startedAt);
    markUploaded(read()[0].id);
    mockApi({}, 500);
    await render(<SessionsScreen />);

    expect(
      await screen.findByText(/^Les temps des parcours ne sont pas disponibles/),
    ).toBeOnTheScreen();
    expect(screen.getByText('Dériveur solitaire')).toBeOnTheScreen();
  });
});
