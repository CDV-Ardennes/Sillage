import { Pressable, StyleSheet, Text } from 'react-native';

import { Colors, Lexend, Spacing } from '@/constants/theme';

/** The secondary action of a white block, such as opening the settings after a refusal. */
export function FieldButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    backgroundColor: Colors.blue,
  },
  pressed: {
    backgroundColor: Colors.ink,
  },
  label: {
    color: Colors.white,
    fontFamily: Lexend.bold,
    fontSize: 20,
    lineHeight: 28,
    textAlign: 'center',
  },
});
