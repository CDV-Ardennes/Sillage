import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useKeepAwake } from 'expo-keep-awake';
import { AccessibilityInfo, Linking } from 'react-native';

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

jest.mock('expo-keep-awake', () => ({ useKeepAwake: jest.fn() }));

async function receive(speed: number): Promise<void> {
  await act(() =>
    taskExecutor()({
      data: { locations: [location(speed)] },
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
