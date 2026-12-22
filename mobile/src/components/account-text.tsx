import { useEffect } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, Text } from 'react-native';

import { Colors, Lexend } from '@/constants/theme';

/** A text of the white field. */
export function AccountText({ children }: { children: string }) {
  return <Text style={styles.text}>{children}</Text>;
}

/** An error in the white field. It is ink, not red: red is for stopping (ADR 0006). */
export function AccountError({ children }: { children: string }) {
  // iOS has no live regions.
  useEffect(() => {
    if (Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility(children);
    }
  }, [children]);

  return (
    <Text style={styles.error} role="alert" accessibilityLiveRegion="assertive">
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: {
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 18,
    lineHeight: 26,
  },
  error: {
    color: Colors.ink,
    fontFamily: Lexend.bold,
    fontSize: 20,
    lineHeight: 28,
  },
});
