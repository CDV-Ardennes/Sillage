import { StyleSheet, View } from 'react-native';
import Animated, { type CSSTransitionProperties, useReducedMotion } from 'react-native-reanimated';

import { Colors } from '@/constants/theme';

/** The switch of a choice on a white block. The row around it answers to the tap, and has the role. */
export function Toggle({ isOn }: { isOn: boolean }) {
  const reduceMotion = useReducedMotion();

  return (
    <View style={[styles.track, isOn && styles.trackOn]}>
      <Animated.View
        style={[
          styles.thumb,
          isOn && styles.thumbOn,
          { transform: [{ translateX: isOn ? TRAVEL : 0 }] },
          !reduceMotion && slide,
        ]}
      />
    </View>
  );
}

const TRAVEL = 22;

/** Outside `StyleSheet.create`, which refuses it on web. */
const slide: CSSTransitionProperties = {
  transitionProperty: 'transform',
  transitionDuration: '160ms',
  transitionTimingFunction: 'ease-out',
};

const styles = StyleSheet.create({
  track: {
    width: 56,
    height: 34,
    justifyContent: 'center',
    paddingHorizontal: 2,
    borderWidth: 2,
    borderColor: Colors.slate,
    borderRadius: 17,
    backgroundColor: Colors.white,
  },
  trackOn: {
    borderColor: Colors.blue,
    backgroundColor: Colors.blue,
  },
  thumb: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.slate,
  },
  thumbOn: {
    backgroundColor: Colors.white,
  },
});
