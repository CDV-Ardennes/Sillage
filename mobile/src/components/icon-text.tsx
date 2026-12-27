import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Lexend, Spacing } from '@/constants/theme';

const ICONS = {
  check: require('@/assets/images/check.svg'),
  clock: require('@/assets/images/clock.svg'),
} as const;

const LOOKS = {
  /** The state of an item, in a list. */
  detail: { icon: 16, tint: Colors.slate },
  /** A state that matters: the icon and the text are larger. */
  state: { icon: 20, tint: Colors.blue },
} as const;

type IconTextProps = { icon: keyof typeof ICONS; look: keyof typeof LOOKS; children: string };

/** A state on a white block: the icon repeats the text, and never replaces it. */
export function IconText({ icon, look, children }: IconTextProps) {
  const { icon: size, tint } = LOOKS[look];

  return (
    <View style={styles.row}>
      <Image
        source={ICONS[icon]}
        tintColor={tint}
        style={{ width: size, height: size }}
        accessible={false}
      />
      <Text style={[styles.text, look === 'state' && styles.state]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  text: {
    flexShrink: 1,
    color: Colors.slate,
    fontFamily: Lexend.medium,
    fontSize: 14,
    lineHeight: 20,
  },
  state: {
    color: Colors.ink,
    fontSize: 16,
    lineHeight: 24,
  },
});
