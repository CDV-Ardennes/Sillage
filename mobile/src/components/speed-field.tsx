import { useTranslation } from 'react-i18next';
import { Linking, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { type CSSAnimationProperties, useReducedMotion } from 'react-native-reanimated';

import { FieldButton } from '@/components/field-button';
import { Figure, figureSizeToFit, figureWidth } from '@/components/figure';
import { PublisherLogo } from '@/components/publisher-logo';
import { Wake } from '@/components/wake';
import { Colors, Gutter, Lexend, MaxFieldWidth, Rounded, Spacing } from '@/constants/theme';
import { useUnits } from '@/hooks/use-units';
import { formatSpeed, WIDEST_SPEED } from '@/speed/format';
import type { SessionStatus } from '@/speed/types';

type SpeedFieldProps = {
  status: SessionStatus;
  speedKn: number | null;
  isSupported: boolean;
};

/** As wide as the widest speed in knots. In km/h, a speed is seldom wider. */
const USUAL_SPEED = '99,9';

function LiveSpeed({ speedKn }: { speedKn: number | null }) {
  const { t } = useTranslation();
  const window = useWindowDimensions();
  const units = useUnits();
  const speed = formatSpeed(speedKn, units);
  const width = Math.min(window.width, MaxFieldWidth) - 2 * (Gutter + Spacing.three);
  // One size for every speed, and a smaller one from 100 km/h.
  const widest =
    figureWidth(speed, 1) > figureWidth(USUAL_SPEED, 1) ? WIDEST_SPEED[units] : USUAL_SPEED;
  const size = Math.min(figureSizeToFit(widest, width), Math.floor(window.height * 0.17));

  return (
    <View style={styles.live}>
      <Figure
        text={speed}
        size={size}
        color={Colors.ink}
        accessibilityLabel={
          speedKn === null
            ? t('speed.screen.unknownSpeed')
            : t('speed.screen.speedLabel', { speed, unit: t(`units.${units}.spokenSpeed`) })
        }
      />
      <Text style={styles.unit} accessibilityElementsHidden importantForAccessibility="no">
        {t(`units.${units}.speed`)}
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
        <FieldButton
          label={t('speed.screen.openSettings')}
          onPress={() => void Linking.openSettings()}
        />
      )}
    </View>
  );
}

function Ready() {
  const { t } = useTranslation();

  return (
    <View style={styles.ready}>
      <Wake top="27%" />
      <Text style={styles.readyText}>{t('speed.screen.ready')}</Text>
      <PublisherLogo />
    </View>
  );
}

/** The large block of the screen: in the ground before a session, white for the live speed or a message. */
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
    ...Rounded.field,
    flexGrow: 1,
    minHeight: 240,
    overflow: 'hidden',
    backgroundColor: Colors.blueDeep,
  },
  fill: {
    position: 'absolute',
    inset: 0,
    backgroundColor: Colors.white,
    transformOrigin: 'bottom',
  },
  live: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.two,
  },
  unit: {
    color: Colors.slate,
    fontFamily: Lexend.semiBold,
    fontSize: 28,
    lineHeight: 36,
  },
  signal: {
    color: Colors.slate,
    fontFamily: Lexend.medium,
    fontSize: 18,
    lineHeight: 26,
    // Two lines, on the narrowest phones.
    minHeight: 52,
    marginTop: Spacing.two,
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
    fontSize: 22,
    lineHeight: 32,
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
    lineHeight: 52,
    padding: Spacing.four,
  },
});
