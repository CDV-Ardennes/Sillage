import { act, fireEvent, screen } from '@testing-library/react-native';
import { useIsFocused } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';
import { State } from 'react-native-gesture-handler';
import {
  createGestureController,
  fireGestureHandler,
  getByGestureTestId,
} from 'react-native-gesture-handler/jest-utils';

import AppTabs from '@/components/app-tabs';
import { SwipeArea, tabAfterSwipe } from '@/components/tab-swipe';
import { useIsMeasuring } from '@/hooks/use-is-measuring';

jest.mock('@/hooks/use-is-measuring', () => ({ useIsMeasuring: jest.fn(() => false) }));

function Focus({ name }: { name: string }) {
  return <Text>{useIsFocused() ? `${name} focused` : name}</Text>;
}

const routes = {
  _layout: AppTabs,
  index: () => <Focus name="speed" />,
  sessions: () => <Focus name="sessions" />,
  records: () => <Focus name="records" />,
  map: () => (
    <SwipeArea>
      <Focus name="map" />
    </SwipeArea>
  ),
  profile: () => <Focus name="profile" />,
};

/** `x` is where the finger ends: negative towards the next tab. */
async function swipe(x: number, { velocityX = 0, on = 'tab-swipe' } = {}): Promise<void> {
  await act(async () => {
    fireGestureHandler(getByGestureTestId(on), [
      { state: State.BEGAN, translationX: 0 },
      { state: State.ACTIVE, translationX: 0 },
      { translationX: x },
      { state: State.END, translationX: x, velocityX },
    ]);
  });
  await act(async () => jest.advanceTimersByTime(1000));
}

function isSwipeEnabled(on = 'tab-swipe'): unknown {
  return (getByGestureTestId(on) as { config: { enabled?: unknown } }).config.enabled;
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.mocked(useIsMeasuring).mockReturnValue(false);
});

afterEach(() => jest.useRealTimers());

describe('tabAfterSwipe', () => {
  it.each([
    ['goes on after a third of the screen', 1, 0.4, 0, 2],
    ['goes back after a third of the screen', 1, -0.4, 0, 0],
    ['stays after a short move', 1, 0.2, 0, 1],
    ['goes on after a quick flick', 1, 0.1, 800, 2],
    ['stays after a flick back', 1, 0.6, -800, 1],
    ['has nothing before the first tab', 0, -0.4, -800, 0],
    ['has nothing after the last tab', 4, 0.4, 800, 4],
    ['stays without a move', 2, 0, 800, 2],
  ])('%s', (_, index, moved, velocity, expected) => {
    expect(tabAfterSwipe(index, moved, velocity)).toBe(expected);
  });
});

describe('a swipe between the tabs', () => {
  it('leads to the next tab, then back', async () => {
    await renderRouter(routes, { initialUrl: '/sessions' });

    await swipe(-500);
    expect(screen).toHavePathname('/records');
    expect(screen.getByText('records focused')).toBeOnTheScreen();

    await swipe(500);
    expect(screen).toHavePathname('/sessions');
  });

  it('draws the next tabs as soon as the finger moves, not before', async () => {
    await renderRouter(routes, { initialUrl: '/sessions' });
    expect(screen.queryByText('records', { includeHiddenElements: true })).toBeNull();

    const finger = createGestureController(getByGestureTestId('tab-swipe'));
    await act(async () => {
      finger.begin();
      finger.activate({ translationX: 0 });
    });
    await act(async () => finger.update({ translationX: -100 }));
    await act(async () => jest.advanceTimersByTime(100));

    // On the way, without the focus: nothing is loaded for them.
    expect(screen.getByText('records')).toBeOnTheScreen();
    expect(screen.getByText('speed')).toBeOnTheScreen();
    expect(screen.getByText('sessions focused')).toBeOnTheScreen();
  });

  it('stays on the tab after a short move', async () => {
    await renderRouter(routes, { initialUrl: '/sessions' });

    await swipe(-30);

    expect(screen).toHavePathname('/sessions');
    expect(screen.getByText('sessions focused')).toBeOnTheScreen();
    expect(screen.queryByText('records')).not.toBeOnTheScreen();
  });

  it('does not leave the speed screen during a measurement', async () => {
    jest.mocked(useIsMeasuring).mockReturnValue(true);
    await renderRouter(routes, { initialUrl: '/' });
    expect(isSwipeEnabled()).toBe(false);

    // The tab bar still works, and the other tabs keep the swipe.
    await fireEvent.press(screen.getByRole('tab', { name: 'Sessions' }));
    expect(screen).toHavePathname('/sessions');
    expect(isSwipeEnabled()).toBe(true);
  });

  it('starts from the band on the map, which keeps its own moves', async () => {
    await renderRouter(routes, { initialUrl: '/map' });
    expect(isSwipeEnabled()).toBe(false);
    expect(isSwipeEnabled('area-swipe')).toBe(true);

    await swipe(-500, { on: 'area-swipe' });

    expect(screen).toHavePathname('/profile');
  });
});
