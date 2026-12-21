import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { SpeedScreen } from '@/components/speed-screen';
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
  resetLocationMock();
});

afterEach(async () => {
  await act(() => stopSession());
  jest.useRealTimers();
});

describe('SpeedScreen', () => {
  it('shows no speed before a session', async () => {
    await render(<SpeedScreen />);

    expect(screen.getByText('–,– nds')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Démarrer' })).toBeOnTheScreen();
  });

  it('measures the speed between start and stop', async () => {
    await render(<SpeedScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Démarrer' }));
    expect(await screen.findByRole('button', { name: 'Arrêter' })).toBeOnTheScreen();
    expect(screen.getByText('Recherche du signal GPS…')).toBeOnTheScreen();

    await receive(6.4 / 1.943844);
    expect(screen.getByText('6,4 nds')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Arrêter' }));
    expect(await screen.findByRole('button', { name: 'Démarrer' })).toBeOnTheScreen();
    expect(screen.getByText('–,– nds')).toBeOnTheScreen();
  });

  it('hides a speed older than 5 s', async () => {
    jest.useFakeTimers();
    await render(<SpeedScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Démarrer' }));
    await receive(3);

    await act(() => jest.advanceTimersByTime(5000));
    expect(screen.getByText('5,8 nds')).toBeOnTheScreen();

    await act(() => jest.advanceTimersByTime(1000));
    expect(screen.getByText('–,– nds')).toBeOnTheScreen();
    expect(screen.getByText('Recherche du signal GPS…')).toBeOnTheScreen();
  });

  it('explains a denied permission', async () => {
    resetLocationMock({ granted: false });
    await render(<SpeedScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Démarrer' }));

    expect(
      await screen.findByText('Autorisez l’accès à votre position pour mesurer la vitesse.'),
    ).toBeOnTheScreen();
  });
});
