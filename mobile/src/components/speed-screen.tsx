import { useKeepAwake } from 'expo-keep-awake';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BestSpeed } from '@/components/best-speed';
import { BlockButton } from '@/components/block-button';
import { Figure } from '@/components/figure';
import { SpeedField } from '@/components/speed-field';
import { Colors, Lexend, MaxFieldWidth, Spacing } from '@/constants/theme';
import { useSpeedSession } from '@/hooks/use-speed-session';
import { formatDuration } from '@/speed/format';
import type { SessionStatus } from '@/speed/types';

/** Keeps the screen on while it is mounted: the live speed is read without touching the phone. */
function KeepAwake() {
  useKeepAwake('speed-session');

  return null;
}

/** iOS has no live regions: VoiceOver reads the state of the session only when it is told to. */
function useStateAnnouncement(status: SessionStatus, hasSpeed: boolean): void {
  const { t } = useTranslation();
  const announcement =
    status === 'denied' || status === 'error'
      ? t(`speed.screen.${status}`)
      : status === 'tracking'
        ? t(hasSpeed ? 'speed.screen.tracking' : 'speed.screen.searching')
        : null;

  useEffect(() => {
    if (Platform.OS === 'ios' && announcement !== null) {
      AccessibilityInfo.announceForAccessibility(announcement);
    }
  }, [announcement]);
}

type SpeedViewProps = {
  status: SessionStatus;
  speedKn: number | null;
  /** Best average speed over 100 m, null until 100 m are covered. */
  best100Kn: number | null;
  elapsedMs: number;
  isSupported: boolean;
  onStart: () => void;
  onStop: () => void;
};

/** What the speed screen shows for a given state of the session. */
export function SpeedView({
  status,
  speedKn,
  best100Kn,
  elapsedMs,
  isSupported,
  onStart,
  onStop,
}: SpeedViewProps) {
  const { t } = useTranslation();
  const { fontScale } = useWindowDimensions();
  const tracking = status === 'tracking';
  const duration = formatDuration(elapsedMs);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <View style={styles.column}>
        {/* The action stays outside: whatever the text size, Arrêter is always in reach. */}
        <ScrollView
          alwaysBounceVertical={false}
          style={styles.scroll}
          contentContainerStyle={styles.content}>
          <View style={styles.header}>
            <Text style={styles.title} role="heading" accessibilityLiveRegion="polite">
              {tracking ? t('speed.screen.tracking') : t('app.name')}
            </Text>
            {tracking && (
              <Figure
                text={duration}
                size={22 * fontScale}
                color={Colors.white}
                accessibilityLabel={t('speed.screen.durationLabel', { duration })}
              />
            )}
          </View>

          <SpeedField status={status} speedKn={speedKn} isSupported={isSupported} />
          {isSupported && tracking && <BestSpeed speedKn={best100Kn} />}
        </ScrollView>

        {isSupported &&
          (tracking ? (
            <BlockButton label={t('speed.screen.stop')} tone="red" onPress={onStop} />
          ) : (
            <BlockButton
              label={t(status === 'starting' ? 'speed.screen.starting' : 'speed.screen.start')}
              tone="white"
              busy={status === 'starting'}
              onPress={onStart}
            />
          ))}
      </View>
    </SafeAreaView>
  );
}

export function SpeedScreen({ isFocused = true }: { isFocused?: boolean }) {
  const { status, speedKn, bests, elapsedMs, isSupported, start, stop } = useSpeedSession();
  useStateAnnouncement(status, speedKn !== null);

  return (
    <>
      {isFocused && <StatusBar style="light" />}
      {isFocused && status === 'tracking' && <KeepAwake />}
      <SpeedView
        status={status}
        speedKn={speedKn}
        best100Kn={bests[100]}
        elapsedMs={elapsedMs}
        isSupported={isSupported}
        onStart={start}
        onStop={stop}
      />
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.blue,
  },
  column: {
    flex: 1,
    alignSelf: 'center',
    width: '100%',
    maxWidth: MaxFieldWidth,
    gap: Spacing.four,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.four,
  },
  // Up to the edges of the screen, so that the scroll indicator doesn't cover the duration.
  scroll: {
    marginHorizontal: -Spacing.four,
  },
  content: {
    flexGrow: 1,
    gap: Spacing.four,
    paddingHorizontal: Spacing.four,
  },
  header: {
    minHeight: 32,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: Spacing.three,
  },
  title: {
    color: Colors.white,
    fontFamily: Lexend.semiBold,
    fontSize: 20,
    lineHeight: 28,
  },
});
