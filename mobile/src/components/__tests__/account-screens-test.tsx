import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import {
  mockWebBrowser,
  rememberLogin,
  resetServers,
  servers,
  store,
  violation,
} from '@/auth/__tests__/coupee-mock';
import { changeClub, getAuthSnapshot, logOut } from '@/auth/session';
import { AuthGate } from '@/components/auth-gate';
import { ProfileScreen } from '@/components/profile-screen';
import { resetLocationMock } from '@/speed/__tests__/location-mock';
import { getUnits, setUnits } from '@/units/units';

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
jest.mock('expo-sqlite', () => jest.requireActual('@/sessions/__tests__/sqlite-mock').mockSqlite);
jest.mock(
  'expo-sqlite/kv-store',
  () => jest.requireActual('@/sessions/__tests__/sqlite-mock').mockKeyValueStore,
);
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);

const onOpenClub = jest.fn();
const onChooseClub = jest.fn();

const KMH = 'Kilomètres par heure et kilomètres';
const ALREADY_USED = 'Ce pseudo est déjà utilisé.';

/** The app, with the profile as its only tab. */
async function launch(): Promise<void> {
  await render(
    <AuthGate>
      <Text>Onglets</Text>
      <ProfileScreen onOpenClub={onOpenClub} onChooseClub={onChooseClub} />
    </AuthGate>,
  );
}

async function press(name: string | RegExp): Promise<void> {
  await fireEvent.press(await screen.findByRole('button', { name }));
}

async function follow(name: string): Promise<void> {
  await fireEvent.press(await screen.findByRole('link', { name }));
}

async function type(nickname: string): Promise<void> {
  await fireEvent.changeText(await screen.findByLabelText('Votre pseudo'), nickname);
}

beforeEach(() => {
  resetLocationMock();
  resetServers();
  mockWebBrowser.openBrowserAsync.mockClear();
});

afterEach(async () => {
  servers.isOnline = true;
  await act(() => logOut());
  await act(() => setUnits('nautical'));
  jest.restoreAllMocks();
  delete process.env.EXPO_PUBLIC_API_URL;
});

describe('AuthGate', () => {
  it('shows nothing of the app before the login and the nickname', async () => {
    await launch();
    expect(
      await screen.findByRole('button', { name: 'Se connecter avec Coupée' }),
    ).toBeOnTheScreen();
    expect(screen.queryByText('Onglets')).toBeNull();

    await press('Se connecter avec Coupée');
    expect(await screen.findByText('Choisissez votre pseudo')).toBeOnTheScreen();
    expect(screen.queryByText('Onglets')).toBeNull();

    await type('Camille');
    await press('Valider');
    expect(await screen.findByText('Onglets')).toBeOnTheScreen();
    expect(screen.getByText('Camille')).toBeOnTheScreen();
  });

  it('shows the app without login in a build without API', async () => {
    delete process.env.EXPO_PUBLIC_API_URL;
    await launch();

    expect(await screen.findByText('Onglets')).toBeOnTheScreen();
    expect(
      screen.getByText('Le profil n’est pas disponible dans cette version de l’application.'),
    ).toBeOnTheScreen();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();

    // The units don't need an account.
    await fireEvent.press(screen.getByRole('radio', { name: KMH }));
    expect(getUnits()).toBe('metric');
  });

  it('can load the profile again', async () => {
    rememberLogin(null);
    servers.isOnline = false;
    await launch();
    expect(await screen.findByRole('alert')).toHaveTextContent(/n’a pas pu être chargé/);

    servers.isOnline = true;
    servers.nickname = 'Camille';
    await press('Réessayer');
    expect(await screen.findByText('Onglets')).toBeOnTheScreen();
  });
});

describe('LoginScreen', () => {
  it('shows no error when the browser is closed', async () => {
    servers.isCancelled = true;
    await launch();
    await press('Se connecter avec Coupée');

    expect(await screen.findByRole('button', { name: 'Se connecter avec Coupée' })).toBeEnabled();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows a failure, and can try again', async () => {
    await launch();
    await screen.findByRole('button', { name: 'Se connecter avec Coupée' });
    servers.tokenAnswer = { status: 500, body: {} };
    await press('Se connecter avec Coupée');
    expect(await screen.findByRole('alert')).toHaveTextContent(/La connexion a échoué/);

    servers.tokenAnswer = null;
    await press('Se connecter avec Coupée');
    expect(await screen.findByText('Choisissez votre pseudo')).toBeOnTheScreen();
  });
});

describe('LoginScreen, legal pages', () => {
  it('opens the terms and the privacy policy before the login', async () => {
    await launch();
    expect(
      await screen.findByText('En vous connectant, vous acceptez les conditions d’utilisation.'),
    ).toBeOnTheScreen();

    await follow('Conditions d’utilisation');
    expect(mockWebBrowser.openBrowserAsync).toHaveBeenLastCalledWith(
      'https://api.example.com/conditions-utilisation',
    );
    await follow('Politique de confidentialité');
    expect(mockWebBrowser.openBrowserAsync).toHaveBeenLastCalledWith(
      'https://api.example.com/confidentialite',
    );
  });

  it('keeps the links after a failed login', async () => {
    await launch();
    await screen.findByRole('button', { name: 'Se connecter avec Coupée' });
    servers.tokenAnswer = { status: 500, body: {} };
    await press('Se connecter avec Coupée');
    await screen.findByRole('alert');

    expect(screen.getAllByRole('link')).toHaveLength(2);
  });
});

describe('NicknameScreen', () => {
  beforeEach(async () => {
    rememberLogin(null);
    await launch();
    await screen.findByText('Choisissez votre pseudo');
  });

  it('shows the message of the API for a refused nickname, and keeps the text', async () => {
    servers.apiAnswers = [violation(ALREADY_USED)];
    await type('Yohan');
    await press('Valider');

    expect(await screen.findByRole('alert')).toHaveTextContent(ALREADY_USED);
    expect(screen.getByLabelText('Votre pseudo')).toHaveDisplayValue('Yohan');
  });

  it('can leave for another account', async () => {
    await press('Se déconnecter');

    expect(
      await screen.findByRole('button', { name: 'Se connecter avec Coupée' }),
    ).toBeOnTheScreen();
  });
});

describe('ProfileScreen', () => {
  beforeEach(async () => {
    rememberLogin('Camille');
    await launch();
    await screen.findByText('Camille');
  });

  it('changes the nickname', async () => {
    await press('Changer de pseudo');
    servers.apiAnswers = [violation(ALREADY_USED)];
    await type('Yohan');
    await press('Enregistrer');
    expect(await screen.findByRole('alert')).toHaveTextContent(ALREADY_USED);

    await type('Embruns');
    await press('Enregistrer');
    expect(await screen.findByText('Embruns')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Votre pseudo')).toBeNull();
  });

  it('forgets a change that is cancelled', async () => {
    await press('Changer de pseudo');
    await type('Embruns');
    await press('Annuler');
    expect(screen.getByText('Camille')).toBeOnTheScreen();

    await press('Changer de pseudo');
    expect(screen.getByLabelText('Votre pseudo')).toHaveDisplayValue('Camille');
  });

  it('offers to choose a club, then to open the one of the sailor', async () => {
    expect(screen.getByText(/voient ce pseudo et votre club/)).toBeOnTheScreen();
    await press('Choisir un club');
    expect(onChooseClub).toHaveBeenCalledTimes(1);

    await act(() => changeClub('019c'));

    expect(screen.getByText('Club 019c')).toBeOnTheScreen();
    await press(/Voir mon club/);
    expect(onOpenClub).toHaveBeenCalledWith('019c');
    await press('Chercher un autre club');
    expect(onChooseClub).toHaveBeenCalledTimes(2);
  });

  it('opens the three legal pages', async () => {
    await follow('Mentions légales');
    await follow('Conditions d’utilisation');
    await follow('Politique de confidentialité');

    expect(mockWebBrowser.openBrowserAsync.mock.calls).toEqual([
      ['https://api.example.com/mentions-legales'],
      ['https://api.example.com/conditions-utilisation'],
      ['https://api.example.com/confidentialite'],
    ]);
  });

  it('says when a legal page can’t open', async () => {
    mockWebBrowser.openBrowserAsync.mockRejectedValueOnce(new Error('No browser'));
    await follow('Mentions légales');
    expect(await screen.findByRole('alert')).toHaveTextContent(/La page n’a pas pu s’ouvrir/);

    await follow('Mentions légales');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('changes the units, and keeps them after a logout', async () => {
    expect(screen.getByRole('radio', { name: 'Nœuds et milles' })).toBeChecked();
    expect(screen.getByText('km/h et km')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('radio', { name: KMH }));
    expect(screen.getByRole('radio', { name: KMH })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Nœuds et milles' })).not.toBeChecked();

    await press('Se déconnecter');
    await screen.findByRole('button', { name: 'Se connecter avec Coupée' });
    expect(getUnits()).toBe('metric');
  });

  it('logs out', async () => {
    await press('Se déconnecter');

    expect(
      await screen.findByRole('button', { name: 'Se connecter avec Coupée' }),
    ).toBeOnTheScreen();
    expect(store.size).toBe(0);
  });

  it('deletes the account after a confirmation only', async () => {
    await press('Supprimer mon compte');
    expect(screen.getByText(/seront supprimés définitivement/)).toBeOnTheScreen();
    await press('Annuler');
    expect(servers.nickname).toBe('Camille');

    await press('Supprimer mon compte');
    await press('Supprimer définitivement');
    expect(
      await screen.findByRole('button', { name: 'Se connecter avec Coupée' }),
    ).toBeOnTheScreen();
    expect(servers.nickname).toBeNull();
  });

  it('says when the deletion fails', async () => {
    await press('Supprimer mon compte');
    servers.isOnline = false;
    await press('Supprimer définitivement');

    expect(await screen.findByRole('alert')).toHaveTextContent(/L’opération a échoué/);
    expect(getAuthSnapshot().status).toBe('loggedIn');
  });
});
