import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Lexend, Rounded, Spacing } from '@/constants/theme';

type SectionProps = {
  title?: string;
  /** At the right of the title. */
  aside?: ReactNode;
  children: ReactNode;
};

/** A white block for one subject, in a column of the blue ground. */
export function Section({ title, aside, children }: SectionProps) {
  return (
    <View style={styles.section}>
      {title !== undefined && (
        <View style={styles.header}>
          <Text style={styles.title} role="heading">
            {title}
          </Text>
          {aside}
        </View>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    ...Rounded.block,
    gap: 12,
    padding: 20,
    backgroundColor: Colors.white,
  },
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: Spacing.three,
  },
  title: {
    color: Colors.ink,
    fontFamily: Lexend.bold,
    fontSize: 20,
    lineHeight: 28,
  },
});
