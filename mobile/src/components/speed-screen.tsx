import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useSpeedSession } from '@/hooks/use-speed-session';
import { useTheme } from '@/hooks/use-theme';
import { formatKnots } from '@/speed/format';
import type { SessionStatus } from '@/speed/types';

type StatusMessage = 'unsupported' | 'denied' | 'error' | 'searching';

function statusMessage(
  status: SessionStatus,
  isSupported: boolean,
  hasSpeed: boolean,
): StatusMessage | null {
  if (!isSupported) {
    return 'unsupported';
  }
  switch (status) {
    case 'denied':
    case 'error':
      return status;
    case 'tracking':
      return hasSpeed ? null : 'searching';
    default:
      return null;
  }
}

export function SpeedScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { status, speedKn, isSupported, start, stop } = useSpeedSession();
  const tracking = status === 'tracking';
  const disabled = !isSupported || status === 'starting';
  const message = statusMessage(status, isSupported, speedKn !== null);
  const speed = formatKnots(speedKn);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ThemedView style={styles.speedSection}>
          <ThemedText
            style={styles.speed}
            accessibilityLabel={
              speedKn === null
                ? t('speed.screen.unknownSpeed')
                : t('speed.screen.speedLabel', { speed })
            }>
            {speed}
            <ThemedText style={styles.unit} themeColor="textSecondary">
              {`\u00a0${t('speed.screen.unit')}`}
            </ThemedText>
          </ThemedText>
          {message !== null && (
            <ThemedText style={styles.message} themeColor="textSecondary">
              {t(`speed.screen.${message}`)}
            </ThemedText>
          )}
        </ThemedView>

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={tracking ? stop : start}
          style={({ pressed }) => [
            styles.button,
            { backgroundColor: theme.text },
            (pressed || disabled) && styles.dimmed,
          ]}>
          <ThemedText type="subtitle" style={{ color: theme.background }}>
            {tracking ? t('speed.screen.stop') : t('speed.screen.start')}
          </ThemedText>
        </Pressable>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    flexDirection: 'row',
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: Spacing.four,
    alignItems: 'center',
    gap: Spacing.four,
    paddingBottom: BottomTabInset + Spacing.three,
    maxWidth: MaxContentWidth,
  },
  speedSection: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
  },
  speed: {
    fontSize: 96,
    lineHeight: 110,
    fontWeight: 700,
    fontVariant: ['tabular-nums'],
  },
  unit: {
    fontSize: 32,
    fontWeight: 600,
  },
  message: {
    textAlign: 'center',
  },
  button: {
    alignSelf: 'stretch',
    alignItems: 'center',
    paddingVertical: Spacing.three,
    borderRadius: Spacing.four,
  },
  dimmed: {
    opacity: 0.6,
  },
});
