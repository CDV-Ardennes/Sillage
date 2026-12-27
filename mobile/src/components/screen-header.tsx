import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { TextButton } from '@/components/text-button';
import { Colors, Lexend, Spacing } from '@/constants/theme';

type ScreenTitleProps = {
  /** `large` for a place, such as a tab. `small` for a step or a state. */
  size: 'large' | 'small';
  /** The title is a state: the screen readers read each change. */
  isLive?: boolean;
  children: string;
};

/** The title of a screen, on the blue ground. */
export function ScreenTitle({ size, isLive = false, children }: ScreenTitleProps) {
  return (
    <Text
      style={[styles.title, size === 'large' && styles.titleLarge]}
      role="heading"
      accessibilityLiveRegion={isLive ? 'polite' : 'none'}>
      {children}
    </Text>
  );
}

type ScreenHeaderProps = ScreenTitleProps & {
  /** At the right of the title, such as the way out. */
  action?: { label: string; onPress: () => void };
  /** In place of an action. */
  aside?: ReactNode;
};

/** The first line of a screen. It keeps its height without anything next to the title. */
export function ScreenHeader({ action, aside, ...title }: ScreenHeaderProps) {
  return (
    <View style={styles.header}>
      <ScreenTitle {...title} />
      {action !== undefined ? <TextButton {...action} /> : aside}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: 40,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    alignContent: 'center',
    justifyContent: 'space-between',
    columnGap: Spacing.three,
    rowGap: Spacing.two,
  },
  title: {
    flexShrink: 1,
    color: Colors.white,
    fontFamily: Lexend.semiBold,
    fontSize: 20,
    lineHeight: 28,
  },
  titleLarge: {
    fontFamily: Lexend.bold,
    fontSize: 28,
    lineHeight: 36,
  },
});
