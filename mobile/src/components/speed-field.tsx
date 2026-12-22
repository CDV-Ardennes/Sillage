import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { Linking, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { type CSSAnimationProperties, useReducedMotion } from 'react-native-reanimated';

import { Figure, figureSizeToFit } from '@/components/figure';
import { Colors, Lexend, MaxFieldWidth, Spacing } from '@/constants/theme';
import { formatKnots } from '@/speed/format';
import type { SessionStatus } from '@/speed/types';

type SpeedFieldProps = {
  status: SessionStatus;
  speedKn: number | null;
  isSupported: boolean;
};

/** The widest speed (the filter stops at 70 kn). One size for every speed. */
const WIDEST_SPEED = '70,0';

function LiveSpeed({ speedKn }: { speedKn: number | null }) {
  const { t } = useTranslation();
  const window = useWindowDimensions();
  const speed = formatKnots(speedKn);
  const width = Math.min(window.width, MaxFieldWidth) - 2 * (Spacing.four + Spacing.three);
  const size = Math.min(figureSizeToFit(WIDEST_SPEED, width), Math.floor(window.height * 0.24));

  return (
    <View style={styles.live}>
      <Figure
        text={speed}
        size={size}
        color={Colors.ink}
        accessibilityLabel={
          speedKn === null
            ? t('speed.screen.unknownSpeed')
            : t('speed.screen.speedLabel', { speed })
        }
      />
      <Text style={styles.unit} accessibilityElementsHidden importantForAccessibility="no">
        {t('speed.screen.unit')}
      </Text>
      {/* Always there, so that the speed doesn't move when the signal comes and goes. */}
      <Text style={styles.signal} accessibilityLiveRegion="polite">
        {speedKn === null ? t('speed.screen.searching') : ''}
      </Text>
    </View>
  );
}

function Problem({ status }: { status: 'denied' | 'error' | 'unsupported' }) {
  const { t } = useTranslation();

  return (
    <View style={styles.problem}>
      <Text style={styles.problemText} role="alert" accessibilityLiveRegion="assertive">
        {t(`speed.screen.${status}`)}
      </Text>
      {status === 'denied' && (
        <Pressable
          accessibilityRole="button"
          onPress={() => void Linking.openSettings()}
          style={({ pressed }) => [styles.settings, pressed && styles.settingsPressed]}>
          <Text style={styles.settingsText}>{t('speed.screen.openSettings')}</Text>
        </Pressable>
      )}
    </View>
  );
}

function Ready() {
  const { t } = useTranslation();

  return (
    <View style={styles.ready}>
      <Text style={styles.readyText}>{t('speed.screen.ready')}</Text>
      <View style={styles.publisher}>
        <Image
          source={require('@/assets/images/cdv-voile-ardennes.png')}
          accessible
          accessibilityLabel={t('app.publisher')}
          contentFit="contain"
          style={styles.publisherLogo}
        />
      </View>
    </View>
  );
}

/** The large block of the screen: hollow before a session, white for the live speed or a message. */
export function SpeedField({ status, speedKn, isSupported }: SpeedFieldProps) {
  const reduceMotion = useReducedMotion();
  const problem = !isSupported
    ? 'unsupported'
    : status === 'denied' || status === 'error'
      ? status
      : null;
  const tracking = isSupported && status === 'tracking';

  return (
    <View style={styles.field}>
      {(tracking || problem !== null) && (
        <Animated.View style={[styles.fill, tracking && !reduceMotion && hoist]} />
      )}
      {tracking ? (
        <LiveSpeed speedKn={speedKn} />
      ) : problem !== null ? (
        <Problem status={problem} />
      ) : (
        <Ready />
      )}
    </View>
  );
}

/** The white goes up like a flag when the measurement starts. Outside `StyleSheet.create`, which refuses it on web. */
const hoist: CSSAnimationProperties = {
  animationName: { from: { transform: [{ scaleY: 0 }] }, to: { transform: [{ scaleY: 1 }] } },
  animationDuration: '240ms',
  animationTimingFunction: 'ease-out',
};

const styles = StyleSheet.create({
  field: {
    flexGrow: 1,
    minHeight: 240,
    borderWidth: 4,
    borderColor: Colors.white,
  },
  fill: {
    position: 'absolute',
    // Over the border too: side by side, a line of blue shows between them.
    inset: -4,
    backgroundColor: Colors.white,
    transformOrigin: 'bottom',
  },
  live: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.three,
  },
  unit: {
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 28,
    lineHeight: 36,
  },
  signal: {
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 18,
    lineHeight: 26,
    // Two lines, on the narrowest phones.
    minHeight: 52,
    marginTop: Spacing.three,
    paddingHorizontal: Spacing.three,
    textAlign: 'center',
  },
  problem: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: Spacing.four,
    padding: Spacing.four,
  },
  problemText: {
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 24,
    lineHeight: 34,
  },
  settings: {
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    backgroundColor: Colors.blue,
  },
  settingsPressed: {
    backgroundColor: Colors.ink,
  },
  settingsText: {
    color: Colors.white,
    fontFamily: Lexend.bold,
    fontSize: 20,
    lineHeight: 28,
    textAlign: 'center',
  },
  ready: {
    flexGrow: 1,
    justifyContent: 'space-between',
    gap: Spacing.four,
  },
  readyText: {
    color: Colors.white,
    fontFamily: Lexend.bold,
    fontSize: 44,
    lineHeight: 54,
    padding: Spacing.four,
  },
  publisher: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.white,
    // Over the edge of the field, for the same reason as `fill`.
    marginLeft: -4,
    marginBottom: -4,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  publisherLogo: {
    width: 128,
    aspectRatio: 988 / 459,
  },
});
