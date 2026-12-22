import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useKeepAwake } from 'expo-keep-awake';
import { AccessibilityInfo, Linking } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { SpeedScreen, SpeedView } from '@/components/speed-screen';
import { location, resetLocationMock, taskExecutor } from '@/speed/__tests__/location-mock';
import { stopSession } from '@/speed/session';

jest.mock(
  'expo-location',
  () => jest.requireActual('@/speed/__tests__/location-mock').mockLocation,
);
jest.mock(
  'expo-task-manager',
  () => jest.requireActual('@/speed/__tests__/location-mock').mockTaskManager,
);

jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual('react-native-reanimated'),
  __esModule: true,
  default: jest.requireActual('react-native-reanimated').default,
  useReducedMotion: jest.fn(() => false),
}));
jest.mock('expo-keep-awake', () => ({ useKeepAwake: jest.fn() }));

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

    await fireEvent.press(screen.getByRole('button', { name: 'Démarrer' }));
    expect(await screen.findByRole('button', { name: 'Arrêter' })).toBeOnTheScreen();
    expect(screen.getByText('Recherche du signal GPS…')).toBeOnTheScreen();
    expect(screen.getByLabelText('Vitesse inconnue')).toBeOnTheScreen();
    expect(useKeepAwake).toHaveBeenCalled();

    await receive(6.4 / 1.943844);
    expect(screen.getByLabelText('6,4 nœuds')).toBeOnTheScreen();
    expect(screen.queryByText('Recherche du signal GPS…')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Arrêter' }));
    expect(await screen.findByRole('button', { name: 'Démarrer' })).toBeOnTheScreen();
    expect(screen.getByText('Prêt à mesurer')).toBeOnTheScreen();
  });

  it('shows the best over 100 m only, during the session', async () => {
    const unknown = 'Meilleure vitesse sur 100 m : pas encore 100 m parcourus';
    const label = 'Meilleure vitesse sur 100 m : 9,7 nœuds';
    await render(<SpeedScreen />);
    expect(screen.queryByText(/Meilleure/)).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Démarrer' }));
    await screen.findByRole('button', { name: 'Arrêter' });
    expect(screen.getAllByLabelText(unknown)[0]).toBeOnTheScreen();
    expect(screen.getByText('—')).toBeOnTheScreen();
    expect(screen.queryByTestId('best-flash', { includeHiddenElements: true })).toBeNull();

    // 600 m at 5 m/s.
    await receive(...Array.from({ length: 121 }, () => 5));
    expect(screen.getAllByLabelText(label)[0]).toBeOnTheScreen();
    expect(screen.getByTestId('best-flash', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.queryByText(/500|1000|1852|NM/)).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Arrêter' }));
    await screen.findByRole('button', { name: 'Démarrer' });
    expect(screen.queryByText(/Meilleure/)).toBeNull();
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
        onStart={jest.fn()}
        onStop={jest.fn()}
      />,
    );

    expect(screen.getByText(/Meilleure sur/)).toBeOnTheScreen();
    expect(screen.queryByTestId('best-flash', { includeHiddenElements: true })).toBeNull();
    jest.mocked(useReducedMotion).mockReturnValue(false);
  });

  it('hides a speed older than 5 s', async () => {
    jest.useFakeTimers();
    await render(<SpeedScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Démarrer' }));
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

    await fireEvent.press(screen.getByRole('button', { name: 'Démarrer' }));

    expect(
      await screen.findByText('Autorisez l’accès à votre position pour mesurer la vitesse.'),
    ).toBeOnTheScreen();

    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    await fireEvent.press(screen.getByRole('button', { name: 'Ouvrir les réglages' }));
    expect(openSettings).toHaveBeenCalled();
  });

  it('lets the screen sleep when another tab is shown', async () => {
    await render(<SpeedScreen isFocused={false} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Démarrer' }));

    expect(await screen.findByRole('button', { name: 'Arrêter' })).toBeOnTheScreen();
    expect(useKeepAwake).not.toHaveBeenCalled();
  });

  it('tells VoiceOver about the state of the session', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    await render(<SpeedScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Démarrer' }));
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
        onStart={jest.fn()}
        onStop={jest.fn()}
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
        onStart={jest.fn()}
        onStop={jest.fn()}
      />,
    );

    expect(
      screen.getByText('Mesure disponible uniquement sur l’application mobile.'),
    ).toBeOnTheScreen();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
