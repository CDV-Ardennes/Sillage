import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AppState, Linking, type AppStateStatus } from 'react-native';

import { mockWebBrowser, rememberLogin, resetServers, servers } from '@/auth/__tests__/coupee-mock';
import { logOut, restoreAuth } from '@/auth/session';
import { ProfileScreen } from '@/components/profile-screen';
import { SessionsScreen } from '@/components/sessions-screen';
import { garmin, mockGarmin, type FakeActivity } from '@/garmin/__tests__/garmin-mock';
import { getGarminSnapshot, startGarminSync, syncGarmin } from '@/garmin/sync';
import { cruise } from '@/imports/__tests__/files-mock';
import { mockPush, push } from '@/push/__tests__/notifications-mock';
import { forgetPush } from '@/push/device';
import { resetNetwork, setOnline } from '@/sessions/__tests__/network-mock';
import { query, setKeyValue } from '@/sessions/__tests__/sqlite-mock';
import { deleteSessionsOf, saveSession } from '@/sessions/storage';
import { startUploads } from '@/sessions/upload';
import { resetLocationMock } from '@/speed/__tests__/location-mock';
import { startSession, stopSession } from '@/speed/session';

jest.mock(
  'expo-notifications',
  () => jest.requireActual('@/push/__tests__/notifications-mock').mockNotifications,
);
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
  'expo-network',
  () => jest.requireActual('@/sessions/__tests__/network-mock').mockNetwork,
);
jest.mock(
  'expo-location',
  () => jest.requireActual('@/speed/__tests__/location-mock').mockLocation,
);
jest.mock(
  'expo-task-manager',
  () => jest.requireActual('@/speed/__tests__/location-mock').mockTaskManager,
);

const T0 = Date.UTC(2026, 11, 20, 12);
const HOUR = 3_600_000;

let stopSync = () => {};
let changeAppState: (state: AppStateStatus) => void;

/** An activity of a few minutes, `hour` hours after T0. */
function activity(hour: number, changes: Partial<FakeActivity> = {}): FakeActivity {
  return {
    id: `019b0000-0000-5000-8000-00000000000${hour}`,
    sport: 'sailing',
    device: 'fenix 8',
    distance: 5556,
    ignored: false,
    points: cruise(T0 + hour * HOUR).map((point) => ({
      ...point,
      latitude: 49.77,
      longitude: 4.72,
      accuracy: null,
    })),
    ...changes,
  };
}

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const press = (name: string | RegExp) => fireEvent.press(button(name));
const ignoredIds = () => garmin.activities.filter(({ ignored }) => ignored).map(({ id }) => id);
const savedRows = () =>
  query('SELECT id, boat_type, source, device FROM speed_session ORDER BY started_at');

async function sync(): Promise<void> {
  await act(async () => {
    stopSync();
    stopSync = startGarminSync();
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
}

async function openSessions(...activities: FakeActivity[]): Promise<void> {
  garmin.activities = activities;
  await sync();
  await render(<SessionsScreen />);
}

beforeEach(async () => {
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    changeAppState = listener as typeof changeAppState;
    return { remove: jest.fn() } as never;
  });
  resetNetwork();
  resetLocationMock();
  resetServers();
  mockGarmin();
  rememberLogin('Camille');
  await act(restoreAuth);
  deleteSessionsOf('019b');
  setKeyValue('last-boat-type', 'dinghy_single');
});

afterEach(async () => {
  await act(stopSession);
  await act(() => logOut());
  stopSync();
  jest.restoreAllMocks();
  mockWebBrowser.openAuthSessionAsync.mockClear();
  delete process.env.EXPO_PUBLIC_API_URL;
});

describe('the Garmin section of the profile', () => {
  it('connects the sailor, then disconnects them', async () => {
    garmin.connected = false;
    await sync();
    await render(<ProfileScreen onOpenClub={jest.fn()} onChooseClub={jest.fn()} />);
    expect(screen.getByText(/enregistrées après la connexion/)).toBeOnTheScreen();

    await press('Connecter Garmin');
    expect(await screen.findByText('Connecté')).toBeOnTheScreen();
    expect(mockWebBrowser.openAuthSessionAsync).toHaveBeenLastCalledWith(
      'https://connect.garmin.com/oauth2Confirm?state=garmin-state',
      'sillage://garmin',
    );
    expect(garmin.login).toEqual({ code: 'code', state: 'garmin-state' });

    await press('Déconnecter Garmin');
    expect(await screen.findByRole('button', { name: 'Connecter Garmin' })).toBeOnTheScreen();
    expect(garmin.connected).toBe(false);
  });

  it('changes nothing when the browser is closed', async () => {
    garmin.connected = false;
    mockWebBrowser.openAuthSessionAsync.mockResolvedValueOnce({ type: 'cancel' });
    await sync();
    await render(<ProfileScreen onOpenClub={jest.fn()} onChooseClub={jest.fn()} />);

    await press('Connecter Garmin');

    expect(button('Connecter Garmin')).toBeEnabled();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(garmin.login).toBeNull();
  });

  it('explains a refusal', async () => {
    garmin.connected = false;
    mockWebBrowser.openAuthSessionAsync.mockResolvedValueOnce({
      type: 'success',
      url: 'sillage://garmin?error=refused',
    });
    await sync();
    await render(<ProfileScreen onOpenClub={jest.fn()} onChooseClub={jest.fn()} />);

    await press('Connecter Garmin');

    expect(await screen.findByRole('alert')).toHaveTextContent(/rien ne peut être importé/);
  });

  it('explains that the activities are not shared', async () => {
    garmin.activitiesShared = false;
    await sync();
    await render(<ProfileScreen onOpenClub={jest.fn()} onChooseClub={jest.fn()} />);

    expect(screen.getByText('Connecté')).toBeOnTheScreen();
    expect(screen.getByText(/Vous ne partagez pas vos activités/)).toBeOnTheScreen();
  });

  it.each([
    [409, /déjà connecté à un autre profil/],
    [503, /Garmin ne répond pas/],
    [500, /L’opération a échoué/],
  ])('explains the error %i of the login', async (status, text) => {
    garmin.connected = false;
    garmin.failures.set('PUT connection', status);
    await sync();
    await render(<ProfileScreen onOpenClub={jest.fn()} onChooseClub={jest.fn()} />);

    await press('Connecter Garmin');

    expect(await screen.findByRole('alert')).toHaveTextContent(text);
  });

  it('stays connected when Garmin does not answer', async () => {
    garmin.failures.set('DELETE connection', 503);
    await sync();
    await render(<ProfileScreen onOpenClub={jest.fn()} onChooseClub={jest.fn()} />);

    await press('Déconnecter Garmin');

    expect(await screen.findByRole('alert')).toHaveTextContent(/Garmin ne répond pas/);
    expect(screen.getByText('Connecté')).toBeOnTheScreen();
  });

  it('can check the connection again', async () => {
    setOnline(false);
    await sync();
    await render(<ProfileScreen onOpenClub={jest.fn()} onChooseClub={jest.fn()} />);
    expect(screen.getByText(/connexion à Garmin est indisponible/)).toBeOnTheScreen();

    setOnline(true);
    await press('Réessayer');

    expect(await screen.findByText('Connecté')).toBeOnTheScreen();
  });
});

describe('the notifications of the new activities', () => {
  const choice = () => screen.getByRole('switch', { name: 'Me prévenir des nouvelles activités' });

  beforeEach(() => {
    forgetPush();
    mockPush();
  });

  const openProfile = async () => {
    await sync();
    await render(<ProfileScreen onOpenClub={jest.fn()} onChooseClub={jest.fn()} />);
  };

  it('are off at first, then follow the choice of the sailor', async () => {
    await openProfile();
    expect(choice()).not.toBeChecked();
    expect(push.calls).toEqual([]);

    await fireEvent.press(choice());
    expect(choice()).toBeChecked();
    expect(push.devices.size).toBe(1);

    await fireEvent.press(choice());
    expect(choice()).not.toBeChecked();
    expect(push.devices.size).toBe(0);
  });

  it('are offered right after the connection, and Android only asks after a yes', async () => {
    garmin.connected = false;
    await openProfile();
    expect(screen.queryByRole('switch')).toBeNull();

    await press('Connecter Garmin');
    expect(await screen.findByText(/peut vous envoyer une notification/)).toBeOnTheScreen();
    expect(push.calls).toEqual([]);

    await press('Me prévenir');
    expect(choice()).toBeChecked();
    expect(push.calls).toContain('ask');
  });

  it('can wait', async () => {
    garmin.connected = false;
    await openProfile();
    await press('Connecter Garmin');

    await fireEvent.press(await screen.findByRole('button', { name: 'Plus tard' }));

    expect(choice()).not.toBeChecked();
    expect(push.calls).toEqual([]);
  });

  it('are not offered when Android would not ask', async () => {
    push.canAskAgain = false;
    garmin.connected = false;
    await openProfile();
    await press('Connecter Garmin');

    expect(await screen.findByRole('switch')).not.toBeChecked();
    expect(screen.queryByRole('button', { name: 'Me prévenir' })).toBeNull();
  });

  it('lead to the settings of the phone after a refusal', async () => {
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    push.willGrant = false;
    await openProfile();

    await fireEvent.press(choice());
    expect(choice()).not.toBeChecked();
    expect(screen.getByText(/Les notifications de Sillage sont bloquées/)).toBeOnTheScreen();
    await press('Ouvrir les réglages');
    expect(openSettings).toHaveBeenCalled();
  });

  it('tell a failure', async () => {
    push.isExpoAvailable = false;
    await openProfile();

    await fireEvent.press(choice());

    expect(await screen.findByRole('alert')).toHaveTextContent(/L’opération a échoué/);
    expect(choice()).not.toBeChecked();
  });
});

describe('the activities of Garmin', () => {
  it('are offered, except those of a session already on the phone', async () => {
    const [during] = activity(2).points;
    saveSession(
      {
        profileId: '019b',
        boatType: 'windfoil',
        startedAt: during.timestamp - 1000,
        endedAt: during.timestamp + 1000,
        bests: { 100: null, 500: null, 1000: null, 1852: null },
      },
      [during],
    );
    await openSessions(activity(3), activity(2), activity(1));

    expect(button(/^Activités Garmin à importer\s: 2$/)).toBeOnTheScreen();
  });

  it('are imported when they are ticked, and ignored otherwise', async () => {
    await openSessions(activity(3), activity(2, { sport: 'other' }), activity(1));
    await press(/^Activités Garmin/);
    // The sailing types are ticked at first.
    expect(screen.getAllByRole('checkbox', { checked: true })).toHaveLength(2);
    expect(screen.getByText('Autre sport')).toBeOnTheScreen();

    await fireEvent.press(screen.getAllByRole('button', { name: /Support de la session/ })[0]);
    await fireEvent.press(screen.getByRole('radio', { name: 'Windfoil' }));
    await press('Importer (2)');
    expect(await screen.findByText('Sessions importées : 2')).toBeOnTheScreen();
    await press('Terminé');

    expect(savedRows()).toEqual([
      {
        id: activity(1).id,
        boat_type: 'dinghy_single',
        source: 'garmin',
        device: 'fenix 8',
      },
      { id: activity(3).id, boat_type: 'windfoil', source: 'garmin', device: 'fenix 8' },
    ]);
    expect(ignoredIds()).toEqual([activity(2).id]);
    expect(screen.queryByRole('button', { name: /^Activités Garmin/ })).toBeNull();
    expect(screen.getAllByText('Garmin, fenix 8')).toHaveLength(2);
  });

  it('are all ignored without a tick, then can come back', async () => {
    await openSessions(activity(2, { sport: 'other' }), activity(1, { sport: 'other' }));
    await press(/^Activités Garmin/);

    await press('Ignorer (2)');
    await fireEvent.press(await screen.findByText('Afficher les activités ignorées'));

    expect(await screen.findAllByRole('checkbox', { checked: false })).toHaveLength(2);
    expect(ignoredIds()).toEqual([]);
    expect(savedRows()).toEqual([]);
  });

  it('come back in the open list, with the ticks as they were', async () => {
    await openSessions(activity(2), activity(1, { ignored: true }));
    await press(/^Activités Garmin/);

    await press('Afficher les activités ignorées');

    expect(await screen.findAllByRole('checkbox')).toHaveLength(2);
    expect(screen.getAllByRole('checkbox', { checked: true })).toHaveLength(1);
  });

  it('stay in the list when their points cannot be loaded', async () => {
    garmin.failures.set(`GET activities/${activity(2).id}`, 500);
    await openSessions(activity(2), activity(1));
    await press(/^Activités Garmin/);

    await press('Importer (2)');

    expect(await screen.findByRole('alert')).toHaveTextContent(/^L’enregistrement a échoué/);
    expect(savedRows()).toHaveLength(1);
    expect(screen.getAllByRole('checkbox')).toHaveLength(1);
    expect(ignoredIds()).toEqual([]);
  });

  it('are not shown without a connection', async () => {
    garmin.connected = false;
    await openSessions();

    expect(screen.queryByRole('button', { name: /Garmin/ })).toBeNull();
    expect(garmin.requests).not.toContain('GET activities');
  });
});

describe('the deletion of a session', () => {
  let stopUploads = () => {};
  const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 50)));
  const deleteOnlySession = async () => {
    await press(/^Supprimer la session/);
    await press(/^Supprimer définitivement/);
  };
  const importOne = async () => {
    await press(/^Activités Garmin/);
    await press('Importer (1)');
    await fireEvent.press(await screen.findByRole('button', { name: 'Terminé' }));
  };

  afterEach(() => stopUploads());

  it('offers the activity of the same trip', async () => {
    const [during] = activity(1).points;
    saveSession(
      {
        profileId: '019b',
        boatType: 'windfoil',
        startedAt: during.timestamp - 1000,
        endedAt: during.timestamp + 1000,
        bests: { 100: null, 500: null, 1000: null, 1852: null },
      },
      [during],
    );
    await openSessions(activity(1));
    expect(screen.queryByRole('button', { name: /^Activités Garmin/ })).toBeNull();

    await deleteOnlySession();

    expect(button(/^Activités Garmin à importer\s: 1$/)).toBeOnTheScreen();
  });

  it('does not offer its own activity again, which comes back only on demand', async () => {
    // Without the sending of the sessions: the API still has the activity.
    await openSessions(activity(1));
    await importOne();
    await deleteOnlySession();
    expect(savedRows()).toEqual([]);
    expect(screen.queryByRole('button', { name: /^Activités Garmin/ })).toBeNull();
    // The API doesn't know it yet, so nothing can bring it back.
    expect(screen.queryByText('Afficher les activités ignorées')).toBeNull();
    await act(syncGarmin);
    expect(screen.queryByRole('button', { name: /^Activités Garmin/ })).toBeNull();

    // As the API does when it receives the deletion.
    servers.deletionAnswers = [{ status: 204 }];
    garmin.activities[0].ignored = true;
    await act(async () => {
      stopUploads = startUploads();
    });
    await settle();
    expect(screen.queryByRole('button', { name: /^Activités Garmin/ })).toBeNull();

    await press('Afficher les activités ignorées');
    expect(await screen.findAllByRole('checkbox', { checked: false })).toHaveLength(1);
  });

  it('never offers the activity between the deletion on the API and the next reading', async () => {
    await openSessions(activity(1));
    await importOne();
    await deleteOnlySession();
    garmin.failures.set('GET', 500);
    servers.deletionAnswers = [{ status: 204 }];
    await act(async () => {
      stopUploads = startUploads();
    });
    await settle();

    expect(query('SELECT * FROM deleted_session')).toEqual([]);
    expect(getGarminSnapshot().status).toBe('failed');
    expect(screen.queryByRole('button', { name: /^Activités Garmin/ })).toBeNull();
  });
});

describe('the reading of Garmin', () => {
  it('says nothing without network, except when the sailor asks for it', async () => {
    await openSessions();
    setOnline(false);
    await sync();
    expect(screen.queryByRole('alert')).toBeNull();

    await press('Synchroniser les activités Garmin');
    expect(await screen.findByRole('alert')).toHaveTextContent(/^Vous êtes hors ligne/);

    setOnline(true);
    garmin.activities = [activity(1)];
    await press('Synchroniser les activités Garmin');
    expect(await screen.findByRole('button', { name: /^Activités Garmin/ })).toBeOnTheScreen();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('starts again when the app comes back to the screen, but never during a measurement', async () => {
    await sync();
    garmin.requests = [];

    await act(async () => changeAppState('background'));
    expect(garmin.requests).toEqual([]);
    await act(async () => changeAppState('active'));
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(garmin.requests).toEqual(['GET connection', 'GET activities']);

    await act(() => startSession({ boatType: 'windfoil', profileId: '019b' }));
    await act(async () => changeAppState('active'));
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(garmin.requests).toHaveLength(2);
  });

  it('forgets the sailor who logs out', async () => {
    garmin.activities = [activity(1)];
    await sync();
    expect(getGarminSnapshot().activities).toHaveLength(1);

    await act(() => logOut());

    expect(getGarminSnapshot()).toEqual({ connection: null, activities: [], status: 'idle' });
  });
});

describe('the deletion of the account', () => {
  it('explains that Garmin does not answer', async () => {
    await sync();
    await render(<ProfileScreen onOpenClub={jest.fn()} onChooseClub={jest.fn()} />);
    await press('Supprimer mon compte');
    jest
      .spyOn(globalThis, 'fetch')
      .mockImplementationOnce(async () => new Response('{}', { status: 503 }));

    await press('Supprimer définitivement');

    expect(await screen.findByRole('alert')).toHaveTextContent(/votre compte n’a pas été supprimé/);
  });
});
