import { render, screen } from '@testing-library/react-native';

import { SessionsView } from '@/components/sessions-screen';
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
