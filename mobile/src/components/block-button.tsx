import { Pressable, StyleSheet, Text } from 'react-native';

import { Colors, Lexend, Spacing } from '@/constants/theme';

type BlockButtonProps = {
  label: string;
  /** `white` starts, `red` stops. */
  tone: 'white' | 'red';
  /** The action is running: the block is hollow and doesn't answer. */
  busy?: boolean;
  /** Something is missing before the action: the block is hollow and doesn't answer. */
  disabled?: boolean;
  onPress: () => void;
};

/** The main action of a screen on the blue ground: a full-width block, large enough for a wet thumb. */
export function BlockButton({
  label,
  tone,
  busy = false,
  disabled = false,
  onPress,
}: BlockButtonProps) {
  const isHollow = busy || disabled;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isHollow, busy }}
      disabled={isHollow}
      onPress={onPress}
      style={({ pressed }) => [
        styles.block,
        tone === 'red' ? styles.red : styles.white,
        pressed && (tone === 'red' ? styles.redPressed : styles.whitePressed),
        isHollow && styles.hollow,
      ]}>
      <Text style={[styles.label, (tone === 'red' || isHollow) && styles.labelOnColor]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  block: {
    minHeight: 84,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    // Red and blue are too close in lightness to touch: the white edge separates them.
    borderWidth: 4,
    borderColor: Colors.white,
  },
  white: {
    backgroundColor: Colors.white,
  },
  whitePressed: {
    backgroundColor: Colors.whitePressed,
  },
  red: {
    backgroundColor: Colors.red,
  },
  redPressed: {
    backgroundColor: Colors.redPressed,
  },
  hollow: {
    backgroundColor: Colors.blue,
  },
  label: {
    color: Colors.ink,
    fontFamily: Lexend.bold,
    fontSize: 28,
    lineHeight: 36,
    textAlign: 'center',
  },
  labelOnColor: {
    color: Colors.white,
  },
});
