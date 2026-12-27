import { useRouter } from 'expo-router';
import { TabSlot, useTabTrigger } from 'expo-router/ui';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { Screen } from 'react-native-screens';
import { scheduleOnRN } from 'react-native-worklets';

import { useIsMeasuring } from '@/hooks/use-is-measuring';

/** The routes of the tabs, in the order of the tab bar. */
export const TAB_NAMES = ['index', 'sessions', 'records', 'map', 'profile'] as const;

const TAB_PATHS = ['/', '/sessions', '/records', '/map', '/profile'] as const;
const SPEED_TAB = TAB_NAMES.indexOf('index');
const MAP_TAB = TAB_NAMES.indexOf('map');

/** Across, before the screen follows the finger: a tap that slips stays a tap. */
const START_PX = 24;
/** Up or down, the finger scrolls. */
const SCROLL_PX = 16;
/** A quick flick is enough, whatever the distance. */
const FLICK_PX_PER_S = 500;
/** Otherwise, a third of the width. */
const TURN_RATIO = 1 / 3;
const SETTLE_MS = 240;

/**
 * The tab where a swipe ends. `moved` is in tabs since the start, and `velocity` in px/s: both are positive towards the
 * next tab. A flick back cancels the swipe.
 */
export function tabAfterSwipe(index: number, moved: number, velocity: number): number {
  'worklet';
  const isBack = moved * velocity < 0 && Math.abs(velocity) > FLICK_PX_PER_S;
  const isFar = Math.abs(moved) > TURN_RATIO || Math.abs(velocity) > FLICK_PX_PER_S;
  if (moved === 0 || isBack || !isFar) {
    return index;
  }

  return Math.min(TAB_NAMES.length - 1, Math.max(0, index + Math.sign(moved)));
}

type Swipe = {
  index: number;
  width: number;
  isEnabled: boolean;
  /** Where the screens are, in tabs. Only read while `isActive`. */
  position: SharedValue<number>;
  isActive: SharedValue<boolean>;
  onStart: () => void;
  onSettled: (index: number) => void;
};

const SwipeContext = createContext<Swipe | null>(null);

/** Leads to the next tabs with a swipe that starts on its child. Does nothing outside the tabs. */
export function SwipeArea({ children }: { children: ReactNode }) {
  const swipe = use(SwipeContext);

  return swipe === null ? (
    children
  ) : (
    <SwipeDetector swipe={swipe} testID="area-swipe">
      {children}
    </SwipeDetector>
  );
}

type SwipeDetectorProps = {
  swipe: Swipe;
  isEnabled?: boolean;
  testID: string;
  children: ReactNode;
};

function SwipeDetector({ swipe, isEnabled = true, testID, children }: SwipeDetectorProps) {
  const { index, width, position, isActive, onStart, onSettled } = swipe;
  const startPosition = useSharedValue(0);
  const startX = useSharedValue(0);

  const pan = usePanGesture({
    testID,
    enabled: isEnabled && swipe.isEnabled,
    maxPointers: 1,
    activeOffsetX: [-START_PX, START_PX],
    failOffsetY: [-SCROLL_PX, SCROLL_PX],
    onActivate: ({ translationX }) => {
      'worklet';
      // The finger may catch the screens before they are settled.
      startPosition.set(isActive.get() ? position.get() : index);
      startX.set(translationX);
      position.set(startPosition.get());
      isActive.set(true);
      scheduleOnRN(onStart);
    },
    onUpdate: ({ translationX }) => {
      'worklet';
      const next = startPosition.get() - (translationX - startX.get()) / width;
      // One tab at a time, and nothing after the last one.
      position.set(
        Math.min(Math.min(TAB_NAMES.length - 1, index + 1), Math.max(Math.max(0, index - 1), next)),
      );
    },
    onDeactivate: ({ velocityX, canceled }) => {
      'worklet';
      const target = canceled ? index : tabAfterSwipe(index, position.get() - index, -velocityX);
      // With reduced motion, Reanimated goes to the end at once.
      position.set(
        withTiming(
          target,
          { duration: SETTLE_MS, easing: Easing.out(Easing.cubic) },
          (isFinished) => {
            if (isFinished) {
              scheduleOnRN(onSettled, target);
            }
          },
        ),
      );
    },
  });

  return (
    <GestureDetector gesture={pan} touchAction="pan-y">
      {children}
    </GestureDetector>
  );
}

type TabPageProps = { tab: number; swipe: Swipe; isVisible: boolean; children: ReactNode };

/** One tab. At rest it doesn't move at all, so that a press on the tab bar is immediate. */
function TabPage({ tab, swipe: { position, isActive, width }, isVisible, children }: TabPageProps) {
  const slide = useAnimatedStyle(() => ({
    transform: [{ translateX: isActive.get() ? (tab - position.get()) * width : 0 }],
  }));

  return (
    <Screen
      activityState={isVisible ? 2 : 0}
      freezeOnBlur={false}
      style={[StyleSheet.absoluteFill, !isVisible && styles.hidden]}>
      <Animated.View style={[styles.fill, slide]}>{children}</Animated.View>
    </Screen>
  );
}

/**
 * The tabs side by side: a swipe leads to the next one, and the screen follows the finger (ADR 0006). There is none
 * from the speed screen during a measurement, where spray and wet hands touch the screen, nor on the map, which moves
 * with the same gesture.
 */
export function SwipeTabSlot() {
  const { width } = useWindowDimensions();
  const router = useRouter();
  const isMeasuring = useIsMeasuring();
  const { getTrigger, switchTab } = useTabTrigger({ name: TAB_NAMES[0] });
  const index = TAB_NAMES.findIndex((name) => getTrigger(name)?.isFocused === true);
  const [isMoving, setIsMoving] = useState(false);
  const [lastIndex, setLastIndex] = useState(index);
  const position = useSharedValue(index);
  const isActive = useSharedValue(false);

  // The new tab is there, after a swipe or a press on the tab bar.
  if (index !== lastIndex) {
    setLastIndex(index);
    setIsMoving(false);
  }

  useEffect(() => {
    if (!isMoving) {
      cancelAnimation(position);
      isActive.set(false);
    }
  }, [isMoving, index, position, isActive]);

  // The router doesn't know a tab before its first visit. It isn't drawn before a swipe towards it.
  useEffect(() => {
    if (index !== -1) {
      TAB_PATHS.filter((_, tab) => Math.abs(tab - index) === 1).forEach((path) =>
        router.prefetch(path),
      );
    }
  }, [index, router]);

  const isEnabled = index !== -1 && !(isMeasuring && index === SPEED_TAB);
  const swipe: Swipe = {
    index,
    width,
    isEnabled,
    position,
    isActive,
    onStart: () => setIsMoving(true),
    onSettled: (target) => {
      if (target === index) {
        setIsMoving(false);
      } else {
        // The screens stay where they are until the new tab has the focus.
        switchTab(TAB_NAMES[target], {});
      }
    },
  };

  return (
    <SwipeContext value={swipe}>
      <SwipeDetector swipe={swipe} isEnabled={index !== MAP_TAB} testID="tab-swipe">
        <View style={styles.pages}>
          <TabSlot
            style={styles.fill}
            renderFn={(descriptor, { isFocused, loaded }) => {
              const tab = TAB_NAMES.findIndex((name) => name === descriptor.route.name);
              // The next tabs are drawn as soon as the finger moves.
              const isVisible = isFocused || (isMoving && Math.abs(tab - index) === 1);

              return loaded || isVisible ? (
                <TabPage key={descriptor.route.key} tab={tab} swipe={swipe} isVisible={isVisible}>
                  {descriptor.render()}
                </TabPage>
              ) : null;
            }}
          />
        </View>
      </SwipeDetector>
    </SwipeContext>
  );
}

const styles = StyleSheet.create({
  pages: {
    flex: 1,
    overflow: 'hidden',
  },
  fill: {
    flex: 1,
  },
  hidden: {
    display: 'none',
  },
});
