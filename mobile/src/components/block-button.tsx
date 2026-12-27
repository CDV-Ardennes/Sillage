import { Pressable, StyleSheet, Text } from 'react-native';

import { Colors, Lexend, Rounded, Spacing } from '@/constants/theme';

type BlockButtonProps = {
  label: string;
  /** `white` starts, `red` stops. */
  tone: 'white' | 'red';
  /** `large` around a measurement, for a wet thumb. `medium` ashore. */
  size?: 'large' | 'medium';
  /** The action is running: the block goes back into the ground and doesn't answer. */
  busy?: boolean;
  /** Something is missing before the action: the block is in the ground and doesn't answer. */
  disabled?: boolean;
  onPress: () => void;
};

/** The main action of a screen on the blue ground: a full-width block. */
export function BlockButton({
  label,
  tone,
  size = 'medium',
  busy = false,
  disabled = false,
  onPress,
}: BlockButtonProps) {
  const isWaiting = busy || disabled;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isWaiting, busy }}
      disabled={isWaiting}
      onPress={onPress}
      style={({ pressed }) => [
        styles.block,
        size === 'large' && styles.large,
        tone === 'red' ? styles.red : styles.white,
        pressed && (tone === 'red' ? styles.redPressed : styles.whitePressed),
        isWaiting && styles.waiting,
      ]}>
      <Text
        style={[
          styles.label,
          size === 'large' && styles.labelLarge,
          tone === 'red' && styles.labelOnRed,
          isWaiting && styles.labelWaiting,
        ]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  block: {
    ...Rounded.action,
    minHeight: 68,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  large: {
    minHeight: 84,
  },
  white: {
    backgroundColor: Colors.white,
  },
  whitePressed: {
    backgroundColor: Colors.whitePressed,
  },
  red: {
    // Red and blue are too close in lightness to touch: the white edge separates them.
    borderWidth: 4,
    borderColor: Colors.white,
    backgroundColor: Colors.red,
  },
  redPressed: {
    backgroundColor: Colors.redPressed,
  },
  waiting: {
    backgroundColor: Colors.blueDeep,
  },
  label: {
    color: Colors.blue,
    fontFamily: Lexend.bold,
    fontSize: 22,
    lineHeight: 30,
    textAlign: 'center',
  },
  labelLarge: {
    fontSize: 28,
    lineHeight: 36,
  },
  labelOnRed: {
    color: Colors.white,
  },
  labelWaiting: {
    color: Colors.blueMist,
  },
});
