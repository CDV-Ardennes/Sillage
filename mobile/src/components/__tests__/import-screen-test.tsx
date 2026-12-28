import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { strToU8 } from 'fflate';

import { rememberLogin, resetServers } from '@/auth/__tests__/coupee-mock';
import { logOut, restoreAuth } from '@/auth/session';
import { AuthGate } from '@/components/auth-gate';
import { SessionsScreen } from '@/components/sessions-screen';
import {
  breakPicker,
  copies,
  cruise,
  HEART_RATE,
  makeFit,
  pick,
  quatix,
  resetFiles,
  SPORTS,
} from '@/imports/__tests__/files-mock';
import { failSqlite, query, setKeyValue } from '@/sessions/__tests__/sqlite-mock';
import { deleteSessionsOf, saveSession } from '@/sessions/storage';
import { resetLocationMock } from '@/speed/__tests__/location-mock';
import { startSession, stopSession } from '@/speed/session';
import { setUnits } from '@/units/units';

jest.mock(
  'expo-document-picker',
  () => jest.requireActual('@/imports/__tests__/files-mock').mockDocumentPicker,
);
jest.mock(
  'expo-file-system',
  () => jest.requireActual('@/imports/__tests__/files-mock').mockFileSystem,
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
  'expo-location',
  () => jest.requireActual('@/speed/__tests__/location-mock').mockLocation,
);
jest.mock(
  'expo-task-manager',
  () => jest.requireActual('@/speed/__tests__/location-mock').mockTaskManager,
);

const T0 = Date.UTC(2025, 6, 14, 12);
const HOUR = 3_600_000;

const at = (hour: number, sport = SPORTS.sailing) => ({
  name: `${hour}.fit`,
  bytes: makeFit(cruise(T0 + hour * HOUR), { sport }),
});
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const press = (name: string | RegExp) => fireEvent.press(button(name));
const savedTypes = () =>
  query('SELECT boat_type FROM speed_session ORDER BY started_at').map((row) => row.boat_type);

async function openImport(): Promise<void> {
  await render(<SessionsScreen />);
  await press('Importer');
  await screen.findByText('Sessions trouvées');
}

beforeEach(async () => {
  resetFiles();
  resetLocationMock();
  resetServers();
  rememberLogin('Camille');
  await act(restoreAuth);
  deleteSessionsOf('019b');
  setKeyValue('last-boat-type', 'dinghy_single');
});

afterEach(async () => {
  failSqlite(null);
  await act(stopSession);
  jest.restoreAllMocks();
  delete process.env.EXPO_PUBLIC_API_URL;
});

describe('the import', () => {
  it('saves the ticked sessions of several files, and says why the others cannot be', async () => {
    saveSession(
      {
        profileId: '019b',
        boatType: 'windsurf',
        startedAt: T0 + 5 * HOUR,
        endedAt: T0 + 6 * HOUR,
        bests: { 100: null, 500: null, 1000: null, 1852: null },
      },
      [{ timestamp: T0 + 5 * HOUR, latitude: 49.86, longitude: 4.6, speed: 5, accuracy: 4 }],
    );
    pick(at(0), at(1), at(2, SPORTS.running), at(5), { name: 'x.fit', bytes: strToU8('bad') });
    await openImport();

    const boxes = screen.getAllByRole('checkbox');
    expect(boxes).toHaveLength(3);
    expect(boxes[0]).not.toBeChecked();
    expect(boxes[1]).toBeChecked();
    expect(boxes[2]).toBeChecked();
    expect(screen.getByText('Course à pied')).toBeOnTheScreen();
    expect(screen.getByText(/^Chevauche une session déjà enregistrée sur/)).toBeOnTheScreen();
    expect(screen.getByText('x.fit')).toBeOnTheScreen();
    expect(screen.getByText('Ce fichier est illisible.')).toBeOnTheScreen();
    expect(screen.getAllByText('Durée 0:59, 6,7 milles')).toHaveLength(4);
    await act(() => setUnits('metric'));
    expect(screen.getAllByText(/^Durée 0:59, 12,3\skm$/)).toHaveLength(4);
    await act(() => setUnits('nautical'));

    await press('Importer (2)');
    expect(await screen.findByText(/^Sessions importées\s:\s2$/)).toBeOnTheScreen();
    await press('Terminé');

    expect(screen.getAllByText('Importée')).toHaveLength(2);
    expect(savedTypes()).toEqual(['dinghy_single', 'dinghy_single', 'windsurf']);
  });

  it('keeps no heart rate and no copy of the file', async () => {
    pick(quatix('dinghy-1'));
    await openImport();
    expect(copies.size).toBe(0);
    await press('Importer (1)');
    await screen.findByText('Import terminé');

    expect(Object.keys(query('SELECT * FROM fix')[0])).toEqual([
      'session_id',
      'timestamp',
      'latitude',
      'longitude',
      'speed',
      'accuracy',
    ]);
    expect(query('SELECT * FROM fix').flatMap(Object.values)).not.toContain(HEART_RATE);
    expect(query('SELECT * FROM speed_session').flatMap(Object.values)).not.toContain(HEART_RATE);
  });

  it('asks for a boat type, for all and for one', async () => {
    setKeyValue('last-boat-type', null);
    pick(at(0), at(1));
    await openImport();
    expect(button('Importer (2)')).toBeDisabled();

    await press(/^Support\s: À choisir$/);
    await fireEvent.press(screen.getByRole('radio', { name: 'Windfoil' }));
    await fireEvent.press(screen.getAllByRole('button', { name: /^Support de la session du/ })[0]);
    await fireEvent.press(screen.getByRole('radio', { name: 'Catamaran' }));
    // The type of all doesn't replace the one of a session.
    await press(/^Support\s: Windfoil$/);
    await fireEvent.press(screen.getByRole('radio', { name: 'Kitefoil' }));
    await press('Importer (2)');
    await screen.findByText('Import terminé');

    expect(savedTypes()).toEqual(['kitefoil', 'catamaran']);
  });

  it('does not import a file again', async () => {
    pick(at(0));
    await openImport();
    await press('Importer (1)');
    await screen.findByText('Import terminé');
    await press('Terminé');
    await press('Importer');

    expect(await screen.findByText('Déjà importée.')).toBeOnTheScreen();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(button('Importer (0)')).toBeDisabled();
  });

  it('imports a file again once its session is deleted', async () => {
    pick(at(0));
    await openImport();
    await press('Importer (1)');
    await screen.findByText('Import terminé');
    await press('Terminé');
    await press(/^Supprimer la session/);
    await press(/^Supprimer définitivement/);
    expect(savedTypes()).toEqual([]);

    await press('Importer');
    await screen.findByText('Sessions trouvées');
    await press('Importer (1)');
    await screen.findByText('Import terminé');
    expect(savedTypes()).toEqual(['dinghy_single']);
  });

  it('refuses two ticked sessions at the same time', async () => {
    pick(at(0), { name: 'b.fit', bytes: makeFit(cruise(T0), { serialNumber: 42 }) });
    await openImport();
    expect(screen.getByText('Chevauche une autre session cochée.')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('checkbox'));
    expect(screen.getAllByRole('checkbox')).toHaveLength(2);
    expect(button('Importer (0)')).toBeDisabled();
  });

  it('keeps the sessions that the phone could not save', async () => {
    pick(at(0), at(1));
    await openImport();
    failSqlite('INSERT INTO fix');
    await press('Importer (2)');

    expect(await screen.findAllByText('L’enregistrement a échoué. Réessayez.')).toHaveLength(2);
    failSqlite(null);
    await press('Importer (2)');
    expect(await screen.findByText(/^Sessions importées\s:\s2$/)).toBeOnTheScreen();
  });

  it('is not available during a measurement, and stops when one starts', async () => {
    pick(at(0), at(1));
    await openImport();
    await press('Importer (2)');
    await act(() => startSession({ boatType: 'windsurf', profileId: '019b' }));

    expect(await screen.findByText(/^Arrêtez la mesure en cours/)).toBeOnTheScreen();
    expect(button(/^Importer \(/)).toBeDisabled();
    await press('Annuler');
    expect(screen.queryByRole('button', { name: 'Importer' })).toBeNull();

    await act(stopSession);
    expect(button('Importer')).toBeOnTheScreen();
  });

  it('comes back to the sessions when the sailor cancels', async () => {
    pick(null);
    await render(<SessionsScreen />);
    await press('Importer');
    expect(screen.getByText('Vos sessions')).toBeOnTheScreen();

    pick(at(0));
    await press('Importer');
    await screen.findByText('Sessions trouvées');
    await press('Annuler');
    expect(screen.getByText('Vos sessions')).toBeOnTheScreen();
    expect(savedTypes()).toEqual([]);
  });

  it('says when the picker cannot open', async () => {
    breakPicker();
    await render(<SessionsScreen />);
    await press('Importer');

    expect(await screen.findByText(/^Le sélecteur de fichiers n’a pas pu/)).toBeOnTheScreen();
  });

  it('needs a login', async () => {
    pick(at(0));
    await render(
      <AuthGate>
        <SessionsScreen />
      </AuthGate>,
    );
    await press('Importer');
    await screen.findByText('Sessions trouvées');
    await act(logOut);

    expect(button('Se connecter avec Coupée')).toBeOnTheScreen();
    expect(screen.queryByText('Sessions trouvées')).toBeNull();
  });

  it('does not exist in a build without login', async () => {
    delete process.env.EXPO_PUBLIC_API_URL;
    await act(restoreAuth);
    await render(<SessionsScreen />);

    expect(screen.getByText('Vos sessions')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Importer' })).toBeNull();
  });
});
