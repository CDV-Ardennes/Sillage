import { useEffect } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, Text } from 'react-native';

import { Colors, Lexend } from '@/constants/theme';

/** iOS has no live regions: the text is read when it appears. */
function useAnnouncement(text: string | null): void {
  useEffect(() => {
    if (Platform.OS === 'ios' && text !== null) {
      AccessibilityInfo.announceForAccessibility(text);
    }
  }, [text]);
}

type AccountTextProps = {
  /** The text appears after an action: the screen readers read it at once. */
  isAnnounced?: boolean;
  children: string;
};

/** A text of the white field. */
export function AccountText({ isAnnounced = false, children }: AccountTextProps) {
  useAnnouncement(isAnnounced ? children : null);

  return (
    <Text style={styles.text} accessibilityLiveRegion={isAnnounced ? 'polite' : 'none'}>
      {children}
    </Text>
  );
}

type AccountErrorProps = {
  /** `white` on the blue ground. */
  tone?: 'ink' | 'white';
  children: string;
};

/** An error, most often in the white field. It is never red: red is for stopping (ADR 0006). */
export function AccountError({ tone = 'ink', children }: AccountErrorProps) {
  useAnnouncement(children);

  return (
    <Text
      style={[styles.error, tone === 'white' && styles.errorOnBlue]}
      role="alert"
      accessibilityLiveRegion="assertive">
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
  errorOnBlue: {
    color: Colors.white,
  },
});
