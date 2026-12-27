import { Image } from 'expo-image';
import { Children, Fragment, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Lexend, Rounded, Spacing } from '@/constants/theme';

type Ground = 'blue' | 'white';

/** Rows in one block, with a line between them. On white, the block is around the group. */
export function RowGroup({ ground, children }: { ground: Ground; children: ReactNode }) {
  return (
    <View style={ground === 'blue' ? styles.groupOnBlue : styles.groupOnWhite}>
      {Children.toArray(children).map((row, index) => (
        <Fragment key={index}>
          {index > 0 && <View style={[styles.line, ground === 'blue' && styles.lineOnBlue]} />}
          {row}
        </Fragment>
      ))}
    </View>
  );
}

const ICONS = {
  /** Goes on in the app. */
  chevron: require('@/assets/images/chevron.svg'),
  /** Opens the browser. */
  external: require('@/assets/images/external.svg'),
  sync: require('@/assets/images/sync.svg'),
} as const;

type RowProps = {
  ground: Ground;
  label: string;
  /** What is chosen, at the right. The label is then lighter. */
  value?: string;
  /** Under the label. */
  detail?: string;
  icon?: keyof typeof ICONS;
  /** `link` opens a page outside the app. */
  role?: 'button' | 'link';
  accessibilityLabel?: string;
  disabled?: boolean;
  onPress: () => void;
};

/** One line that answers to a tap. */
export function Row({
  ground,
  label,
  value,
  detail,
  icon = 'chevron',
  role = 'button',
  accessibilityLabel,
  disabled = false,
  onPress,
}: RowProps) {
  const isOnBlue = ground === 'blue';

  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        isOnBlue && styles.rowOnBlue,
        pressed && (isOnBlue ? styles.pressedOnBlue : styles.pressed),
      ]}>
      <View style={[styles.texts, value !== undefined && styles.textsWithValue]}>
        <Text
          style={[
            styles.label,
            isOnBlue && styles.onBlue,
            value !== undefined && (isOnBlue ? styles.nameOnBlue : styles.detail),
          ]}>
          {label}
        </Text>
        {detail !== undefined && <Text style={styles.detail}>{detail}</Text>}
        {value !== undefined && (
          <Text style={[styles.value, isOnBlue && styles.onBlue]}>{value}</Text>
        )}
      </View>
      <Image
        source={ICONS[icon]}
        tintColor={isOnBlue ? Colors.blueMist : Colors.blue}
        style={styles.icon}
        accessible={false}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  groupOnBlue: {
    ...Rounded.control,
    overflow: 'hidden',
    backgroundColor: Colors.blueDeep,
  },
  // The rows already have a space above and below their text.
  groupOnWhite: {
    marginVertical: -Spacing.two,
  },
  line: {
    height: 1,
    backgroundColor: Colors.whiteLine,
  },
  lineOnBlue: {
    marginHorizontal: Spacing.three,
    backgroundColor: Colors.blueLine,
  },
  row: {
    ...Rounded.cell,
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: Spacing.two,
    // The pressed state is wider than the text.
    marginHorizontal: -Spacing.two,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.two,
  },
  rowOnBlue: {
    marginHorizontal: 0,
    paddingLeft: Spacing.three,
    paddingRight: 12,
    borderRadius: 0,
  },
  pressed: {
    backgroundColor: Colors.blueSoft,
  },
  pressedOnBlue: {
    backgroundColor: Colors.blueDeepPressed,
  },
  texts: {
    flex: 1,
  },
  // The value goes under its name when the text is too large.
  textsWithValue: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: Spacing.two,
  },
  label: {
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 17,
    lineHeight: 25,
  },
  nameOnBlue: {
    color: Colors.blueMist,
    fontFamily: Lexend.medium,
  },
  detail: {
    color: Colors.slate,
    fontFamily: Lexend.medium,
    fontSize: 15,
    lineHeight: 22,
  },
  value: {
    flexGrow: 1,
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 18,
    lineHeight: 26,
    textAlign: 'right',
  },
  onBlue: {
    color: Colors.white,
  },
  icon: {
    width: 24,
    height: 24,
  },
});
