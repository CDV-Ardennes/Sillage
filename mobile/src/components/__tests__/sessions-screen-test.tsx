import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { SessionsScreen, SessionsView } from '@/components/sessions-screen';
import { mockApi } from '@/record-areas/__tests__/api-mock';
import { getSavedSessions, markUploaded, saveSession } from '@/sessions/storage';
import type { SavedSession } from '@/sessions/types';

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

    expect(screen.queryByRole('button')).toBeNull();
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
