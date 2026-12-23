import { Pressable, StyleSheet, Text } from 'react-native';

import { Colors, Lexend, Spacing } from '@/constants/theme';

type TextButtonProps = {
  label: string;
  /** `white` on the blue ground, `ink` on a white block. */
  tone?: 'white' | 'ink';
  /** `link` opens a page outside the app. */
  role?: 'button' | 'link';
  /** Replaces the label for the screen readers, when the label alone is ambiguous. */
  accessibilityLabel?: string;
  disabled?: boolean;
  onPress: () => void;
};

/** An underlined text, for an action that must not compete with the content. */
export function TextButton({
  label,
  tone = 'white',
  role = 'button',
  accessibilityLabel,
  disabled = false,
  onPress,
}: TextButtonProps) {
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        pressed && (tone === 'white' ? styles.pressedOnBlue : styles.pressedOnWhite),
      ]}>
      <Text style={[styles.label, tone === 'ink' && styles.labelInk]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Its target is 48 px high, but the line around it isn't.
  button: {
    minHeight: 48,
    justifyContent: 'center',
    marginVertical: -Spacing.two,
    marginHorizontal: -Spacing.two,
    paddingHorizontal: Spacing.two,
  },
  pressedOnBlue: {
    backgroundColor: Colors.ink,
  },
  pressedOnWhite: {
    backgroundColor: Colors.whitePressed,
  },
  label: {
    color: Colors.white,
    fontFamily: Lexend.bold,
    fontSize: 20,
    lineHeight: 28,
    textDecorationLine: 'underline',
  },
  labelInk: {
    color: Colors.ink,
    fontSize: 18,
    lineHeight: 26,
  },
});
