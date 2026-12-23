import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { useKeepAwake } from 'expo-keep-awake';
import { AccessibilityInfo, Linking, StyleSheet } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { SessionsScreen } from '@/components/sessions-screen';
import { SpeedScreen, SpeedView } from '@/components/speed-screen';
import { setKeyValue } from '@/sessions/__tests__/sqlite-mock';
import { getSavedSessions, setLastBoatType } from '@/sessions/storage';
import { location, resetLocationMock, taskExecutor } from '@/speed/__tests__/location-mock';
import { dismissResult, getSessionSnapshot, stopSession } from '@/speed/session';
import { setUnits } from '@/units/units';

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
  'expo-secure-store',
  () => jest.requireActual('@/auth/__tests__/coupee-mock').mockSecureStore,
);
jest.mock(
  'expo-web-browser',
  () => jest.requireActual('@/auth/__tests__/coupee-mock').mockWebBrowser,
);
jest.mock('expo-crypto', () => jest.requireActual('@/auth/__tests__/coupee-mock').mockCrypto);

jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual('react-native-reanimated'),
  __esModule: true,
  default: jest.requireActual('react-native-reanimated').default,
  useReducedMotion: jest.fn(() => false),
}));
jest.mock('expo-keep-awake', () => ({ useKeepAwake: jest.fn() }));

async function press(name: string): Promise<void> {
  await fireEvent.press(await screen.findByRole('button', { name }));
}

/** Démarrer, a boat type, Confirmer. */
async function start(boatType = 'Windfoil'): Promise<void> {
  await press('Démarrer');
  await fireEvent.press(screen.getByRole('radio', { name: boatType }));
  await press('Confirmer');
}

/** What the tests of `SpeedView` don't look at. */
const view = {
  step: { name: 'none' },
  result: null,
  onStep: jest.fn(),
  onChoose: jest.fn(),
  onStart: jest.fn(),
  onStop: jest.fn(),
  onCloseResult: jest.fn(),
} as const;

async function receive(...speeds: number[]): Promise<void> {
  const now = Date.now();
  await act(() =>
    taskExecutor()({
      data: { locations: speeds.map((speed, second) => location(speed, 5, now + second * 1000)) },
      error: null,
      executionInfo: { eventId: '1', taskName: 'sillage-speed-tracking' },
    }),
  );
}

beforeEach(() => {
  jest.mocked(useKeepAwake).mockClear();
  resetLocationMock();
});

afterEach(async () => {
  await act(() => stopSession());
  await act(() => dismissResult());
  await act(() => setUnits('nautical'));
  jest.useRealTimers();
});

describe('SpeedScreen', () => {
  it('shows no speed before a session', async () => {
    await render(<SpeedScreen />);

    expect(screen.getByText('Prêt à mesurer')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Vitesse inconnue')).toBeNull();
    expect(screen.getByRole('button', { name: 'Démarrer' })).toBeOnTheScreen();
    expect(useKeepAwake).not.toHaveBeenCalled();
  });

  it('measures the speed between start and stop', async () => {
    await render(<SpeedScreen />);

    await start();
    expect(await screen.findByRole('button', { name: 'Arrêter' })).toBeOnTheScreen();
    expect(screen.getByText('Recherche du signal GPS…')).toBeOnTheScreen();
    expect(screen.getByLabelText('Vitesse inconnue')).toBeOnTheScreen();
    expect(useKeepAwake).toHaveBeenCalled();

    await receive(6.4 / 1.943844);
    expect(screen.getByLabelText('6,4 nœuds')).toBeOnTheScreen();
    expect(screen.queryByText('Recherche du signal GPS…')).toBeNull();

    await press('Arrêter');
    await press('Arrêter la session');
    expect(await screen.findByRole('button', { name: 'Démarrer' })).toBeOnTheScreen();
    await press('Terminé');
    expect(screen.getByText('Prêt à mesurer')).toBeOnTheScreen();
  });

  it('shows the best over 100 m only, during the session', async () => {
    const unknown = 'Meilleure vitesse sur 100 m : pas encore 100 m parcourus';
    const label = 'Meilleure vitesse sur 100 m : 9,7 nœuds';
    await render(<SpeedScreen />);
    expect(screen.queryByText(/Meilleure/)).toBeNull();

    await start();
    await screen.findByRole('button', { name: 'Arrêter' });
    expect(screen.getAllByLabelText(unknown)[0]).toBeOnTheScreen();
    expect(screen.getByText('—')).toBeOnTheScreen();
    expect(screen.queryByTestId('best-flash', { includeHiddenElements: true })).toBeNull();

    // 600 m at 5 m/s.
    await receive(...Array.from({ length: 121 }, () => 5));
    expect(screen.getAllByLabelText(label)[0]).toBeOnTheScreen();
    expect(screen.getByTestId('best-flash', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.queryByText(/500|1000|1852|NM/)).toBeNull();
  });

  it('asks for the boat type before the first session of the phone', async () => {
    setKeyValue('last-boat-type', null);
    await render(<SpeedScreen />);
    await press('Démarrer');

    expect(screen.getAllByRole('radio')).toHaveLength(11);
    expect(screen.queryByRole('radio', { checked: true })).toBeNull();
    expect(screen.getByRole('button', { name: 'Confirmer' })).toBeDisabled();

    await press('Annuler');
    expect(screen.getByText('Prêt à mesurer')).toBeOnTheScreen();
    expect(getSessionSnapshot().status).toBe('idle');
  });

  it('starts with the last choice in one tap', async () => {
    setLastBoatType('dinghy_double');
    await render(<SpeedScreen />);
    await press('Démarrer');

    expect(screen.getByRole('radio', { checked: true })).toHaveAccessibleName('Dériveur double');
    await press('Confirmer');
    expect(await screen.findByRole('button', { name: 'Arrêter' })).toBeOnTheScreen();
  });

  it('never stops on a double tap', async () => {
    await render(<SpeedScreen />);
    await start();
    await receive(3);

    await press('Arrêter');
    expect(screen.getByRole('button', { name: 'Arrêter la session' })).toBeOnTheScreen();
    expect(screen.getByLabelText('5,8 nœuds')).toBeOnTheScreen();
    // The second tap lands on the last block of the screen.
    const buttons = screen.getAllByRole('button');
    expect(buttons.at(-1)).toHaveAccessibleName('Continuer');
    await fireEvent.press(buttons[buttons.length - 1]);

    expect(screen.getByRole('button', { name: 'Arrêter' })).toBeOnTheScreen();
    expect(getSessionSnapshot().status).toBe('tracking');
  });

  it('shows the result until the next start, then the session is in the list', async () => {
    await render(<SpeedScreen />);
    await start('Quillard de sport');
    // 600 m at 5 m/s.
    await receive(...Array.from({ length: 121 }, () => 5));
    await press('Arrêter');
    await press('Arrêter la session');

    expect(await screen.findByText('Session terminée')).toBeOnTheScreen();
    expect(screen.getByText('Quillard de sport')).toBeOnTheScreen();
    expect(screen.getByLabelText('Durée 0:00')).toBeOnTheScreen();
    expect(screen.getByText('Session enregistrée sur ce téléphone.')).toBeOnTheScreen();
    const bests = [
      'Meilleure vitesse sur 100\u00a0m\u00a0: 9,7 nœuds',
      'Meilleure vitesse sur 500\u00a0m\u00a0: 9,7 nœuds',
      'Meilleure vitesse sur 1\u202f000\u00a0m\u00a0: distance non atteinte',
      'Meilleure vitesse sur 1\u00a0mille\u00a0: distance non atteinte',
    ];
    bests.forEach((label) => expect(screen.getAllByLabelText(label)[0]).toBeOnTheScreen());
    expect(screen.getAllByText('—')).toHaveLength(2);

    await start();
    expect(await screen.findByRole('button', { name: 'Arrêter' })).toBeOnTheScreen();
    expect(screen.queryByText('Session terminée')).toBeNull();

    await screen.unmount();
    await render(<SessionsScreen />);
    expect(screen.getAllByText('Quillard de sport')).toHaveLength(1);
    bests.forEach((label) => expect(screen.getAllByLabelText(label)[0]).toBeOnTheScreen());
  });

  it('says that a session without a valid point is not saved', async () => {
    await render(<SpeedScreen />);
    await start();
    await press('Arrêter');
    await press('Arrêter la session');

    expect(
      await screen.findByText('Aucun point GPS valide\u00a0: la session n’est pas enregistrée.'),
    ).toBeOnTheScreen();
  });

  it('does not flash the best with reduced motion', async () => {
    jest.mocked(useReducedMotion).mockReturnValue(true);
    await render(
      <SpeedView
        status="tracking"
        speedKn={9.7}
        best100Kn={9.7}
        elapsedMs={0}
        isSupported
        {...view}
      />,
    );

    expect(screen.getByText(/Meilleure sur/)).toBeOnTheScreen();
    expect(screen.queryByTestId('best-flash', { includeHiddenElements: true })).toBeNull();
    jest.mocked(useReducedMotion).mockReturnValue(false);
  });

  it('follows a change of unit, without any effect on the session', async () => {
    const flash = () => screen.getByTestId('best-flash', { includeHiddenElements: true });
    await render(<SpeedScreen />);
    await start();
    // 600 m at 5 m/s.
    await receive(...Array.from({ length: 121 }, () => 5));
    const { bests } = getSessionSnapshot();
    const lastFlash = flash();

    await act(() => setUnits('metric'));
    expect(screen.getByLabelText('18,0 kilomètres par heure')).toBeOnTheScreen();
    expect(
      screen.getAllByLabelText(/^Meilleure vitesse sur 100.m.: 18,0 kilomètres par heure$/)[0],
    ).toBeOnTheScreen();
    expect(screen.getAllByText('km/h').length).toBeGreaterThan(0);
    expect(screen.queryByText('nœuds', { includeHiddenElements: true })).toBeNull();
    expect(screen.queryByLabelText(/nœuds/)).toBeNull();
    // The same element: the block doesn't flash again.
    expect(flash()).toBe(lastFlash);
    expect(getSessionSnapshot().status).toBe('tracking');
    expect(getSessionSnapshot().bests).toBe(bests);

    await press('Arrêter');
    await press('Arrêter la session');
    const caption = await screen.findByText('Meilleures vitesses, en km/h');
    expect(caption).toHaveAccessibleName('Meilleures vitesses, en kilomètres par heure');
    expect(screen.getAllByLabelText(/sur 500.m.: 18,0 kilomètres par heure$/)[0]).toBeOnTheScreen();
    const saved = getSavedSessions(null);
    expect(saved.status === 'ready' && saved.sessions[0].bests).toEqual(bests);
  });

  it('flashes for a better value on the screen, not for another unit', async () => {
    const speedView = (best100Kn: number) => (
      <SpeedView
        status="tracking"
        speedKn={9.7}
        best100Kn={best100Kn}
        elapsedMs={0}
        isSupported
        {...view}
      />
    );
    const flash = () => screen.getByTestId('best-flash', { includeHiddenElements: true });
    await render(speedView(10));
    let last = flash();

    await act(() => setUnits('metric'));
    expect(flash()).toBe(last);

    // Still 18,5 km/h.
    await screen.rerender(speedView(10.001));
    expect(flash()).toBe(last);

    // 18,6 km/h, although it is still 10,0 knots.
    await screen.rerender(speedView(10.04));
    expect(flash()).not.toBe(last);
    last = flash();

    await act(() => setUnits('nautical'));
    expect(flash()).toBe(last);
  });

  it('keeps the size of the live speed up to 100 km/h', async () => {
    const sizeOf = async (speedKn: number, label: string) => {
      await render(
        <SpeedView
          status="tracking"
          speedKn={speedKn}
          best100Kn={null}
          elapsedMs={0}
          isSupported
          {...view}
        />,
      );
      const digit = within(screen.getByLabelText(label)).getAllByText(/\d/)[0];
      const { fontSize } = StyleSheet.flatten(digit.props.style);
      await screen.unmount();

      return fontSize;
    };
    const inKnots = await sizeOf(70, '70,0 nœuds');

    await act(() => setUnits('metric'));
    expect(await sizeOf(5, '9,3 kilomètres par heure')).toBe(inKnots);
    expect(await sizeOf(99.9 / 1.852, '99,9 kilomètres par heure')).toBe(inKnots);
    expect(await sizeOf(70, '129,6 kilomètres par heure')).toBeLessThan(inKnots);
  });

  it('hides a speed older than 5 s', async () => {
    jest.useFakeTimers();
    await render(<SpeedScreen />);
    await start();
    await receive(3);

    await act(() => jest.advanceTimersByTime(5000));
    expect(screen.getByLabelText('5,8 nœuds')).toBeOnTheScreen();

    expect(screen.getByLabelText('Durée 0:05')).toBeOnTheScreen();

    await act(() => jest.advanceTimersByTime(1000));
    expect(screen.getByLabelText('Vitesse inconnue')).toBeOnTheScreen();
    expect(screen.getByText('Recherche du signal GPS…')).toBeOnTheScreen();
  });

  it('explains a denied permission', async () => {
    resetLocationMock({ granted: false });
    await render(<SpeedScreen />);

    await start();

    expect(
      await screen.findByText('Autorisez l’accès à votre position pour mesurer la vitesse.'),
    ).toBeOnTheScreen();

    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    await fireEvent.press(screen.getByRole('button', { name: 'Ouvrir les réglages' }));
    expect(openSettings).toHaveBeenCalled();
  });

  it('lets the screen sleep when another tab is shown', async () => {
    await render(<SpeedScreen isFocused={false} />);

    await start();

    expect(await screen.findByRole('button', { name: 'Arrêter' })).toBeOnTheScreen();
    expect(useKeepAwake).not.toHaveBeenCalled();
  });

  it('tells VoiceOver about the state of the session', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    await render(<SpeedScreen />);

    await start();
    await screen.findByRole('button', { name: 'Arrêter' });
    expect(announce).toHaveBeenLastCalledWith('Recherche du signal GPS…');

    await receive(3);
    expect(announce).toHaveBeenLastCalledWith('Mesure en cours');
  });

  it('names the starting state', async () => {
    await render(
      <SpeedView
        status="starting"
        speedKn={null}
        best100Kn={null}
        elapsedMs={0}
        isSupported
        {...view}
      />,
    );

    expect(screen.getByRole('button', { name: 'Démarrage…' })).toBeDisabled();
  });

  it('offers no action when the measurement is not supported', async () => {
    await render(
      <SpeedView
        status="idle"
        speedKn={null}
        best100Kn={null}
        elapsedMs={0}
        isSupported={false}
        {...view}
      />,
    );

    expect(
      screen.getByText('Mesure disponible uniquement sur l’application mobile.'),
    ).toBeOnTheScreen();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
