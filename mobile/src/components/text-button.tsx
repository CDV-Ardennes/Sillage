import { Pressable, StyleSheet, Text } from 'react-native';

import { Colors, Lexend, Spacing } from '@/constants/theme';

type TextButtonProps = {
  label: string;
  /**
   * `chip` is a small block on the blue ground, for a way out next to a title. `underlined` is a text on the blue
   * ground. `blue` is a text on a white block.
   */
  look?: 'chip' | 'underlined' | 'blue';
  /** `link` opens a page outside the app. */
  role?: 'button' | 'link';
  /** Replaces the label for the screen readers, when the label alone is ambiguous. */
  accessibilityLabel?: string;
  disabled?: boolean;
  onPress: () => void;
};

/** An action that must not compete with the content. */
export function TextButton({
  label,
  look = 'chip',
  role = 'button',
  accessibilityLabel,
  disabled = false,
  onPress,
}: TextButtonProps) {
  const isChip = look === 'chip';

  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      // The chip is 40 px high: its target is 48.
      hitSlop={isChip ? { top: Spacing.one, bottom: Spacing.one } : undefined}
      style={({ pressed }) => [
        isChip ? styles.chip : styles.text,
        pressed && (look === 'blue' ? styles.pressedOnWhite : styles.pressedOnBlue),
      ]}>
      <Text
        style={[
          styles.label,
          look === 'underlined' && styles.labelUnderlined,
          look === 'blue' && styles.labelBlue,
        ]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 20,
    backgroundColor: Colors.blueDeep,
  },
  // Its target is 48 px high, but the line around it isn't.
  text: {
    minHeight: 48,
    justifyContent: 'center',
    marginVertical: -Spacing.two,
    marginHorizontal: -Spacing.two,
    paddingHorizontal: Spacing.two,
    borderRadius: 14,
  },
  pressedOnBlue: {
    backgroundColor: Colors.blueDeepPressed,
  },
  pressedOnWhite: {
    backgroundColor: Colors.blueSoft,
  },
  label: {
    color: Colors.white,
    fontFamily: Lexend.semiBold,
    fontSize: 16,
    lineHeight: 24,
  },
  labelUnderlined: {
    textDecorationLine: 'underline',
  },
  labelBlue: {
    color: Colors.blue,
  },
});
