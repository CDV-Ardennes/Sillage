import { Pressable, StyleSheet, Text } from 'react-native';

import { Colors, Lexend, Rounded, Spacing } from '@/constants/theme';

type FieldButtonProps = {
  label: string;
  /** `blue` is the action that a white block asks for, `soft` a quiet one. `deep` is on the blue ground. */
  tone?: 'blue' | 'soft' | 'deep';
  /** Replaces the label for the screen readers, when the label alone is ambiguous. */
  accessibilityLabel?: string;
  /** Another action is running. */
  disabled?: boolean;
  onPress: () => void;
};

/** The secondary action of a screen, such as opening the settings after a refusal. */
export function FieldButton({
  label,
  tone = 'blue',
  accessibilityLabel,
  disabled = false,
  onPress,
}: FieldButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, GROUNDS[tone][pressed ? 'pressed' : 'rest']]}>
      <Text style={[styles.label, tone === 'soft' && styles.labelSoft]}>{label}</Text>
    </Pressable>
  );
}

const GROUNDS = {
  blue: {
    rest: { backgroundColor: Colors.blue },
    pressed: { backgroundColor: Colors.blueDeep },
  },
  soft: {
    rest: { backgroundColor: Colors.blueSoft },
    pressed: { backgroundColor: Colors.blueSoftPressed },
  },
  deep: {
    rest: { backgroundColor: Colors.blueDeep },
    pressed: { backgroundColor: Colors.blueDeepPressed },
  },
};

const styles = StyleSheet.create({
  button: {
    ...Rounded.control,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  label: {
    color: Colors.white,
    fontFamily: Lexend.semiBold,
    fontSize: 18,
    lineHeight: 26,
    textAlign: 'center',
  },
  labelSoft: {
    color: Colors.blue,
  },
});
