import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { type CSSAnimationProperties, useReducedMotion } from 'react-native-reanimated';

import { Figure, figureWidth } from '@/components/figure';
import { Colors, Lexend, Spacing } from '@/constants/theme';
import { formatKnots, WIDEST_SPEED } from '@/speed/format';

/** Width of « Meilleure », so that the label breaks before the value has to go under it. */
const LABEL_WIDTH = 88;

type BestContentProps = {
  speed: string;
  color: string;
  accessibilityLabel: string;
};

function BestContent({ speed, color, accessibilityLabel }: BestContentProps) {
  const { t } = useTranslation();
  const { fontScale } = useWindowDimensions();
  const size = 36 * fontScale;

  return (
    <View accessible accessibilityLabel={accessibilityLabel} style={styles.content}>
      <Text style={[styles.text, { color, flexGrow: 1, flexBasis: LABEL_WIDTH * fontScale }]}>
        {t('speed.screen.best100')}
      </Text>
      <View style={styles.value}>
        {/* As wide as the widest speed: a new digit doesn't move the label. */}
        <View style={[styles.figure, { minWidth: figureWidth(WIDEST_SPEED, size) }]}>
          <Figure text={speed} size={size} color={color} accessibilityLabel={accessibilityLabel} />
        </View>
        <Text style={[styles.text, { color }]}>{t('speed.screen.unit')}</Text>
      </View>
    </View>
  );
}

/** The best average speed over 100 m of the session. It flashes inverted when it gets better. */
export function BestSpeed({ speedKn }: { speedKn: number | null }) {
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const speed = speedKn === null ? '—' : formatKnots(speedKn);
  const accessibilityLabel =
    speedKn === null ? t('speed.screen.unknownBest100') : t('speed.screen.best100Label', { speed });

  return (
    <View style={styles.block}>
      <BestContent speed={speed} color={Colors.ink} accessibilityLabel={accessibilityLabel} />
      {speedKn !== null && !reduceMotion && (
        // The key restarts the flash for each new value on the screen.
        <Animated.View
          key={speed}
          testID="best-flash"
          aria-hidden
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[styles.flash, flash]}>
          <BestContent speed={speed} color={Colors.yellow} accessibilityLabel="" />
        </Animated.View>
      )}
    </View>
  );
}

/** Inverted, then back at once, without a fade. Outside `StyleSheet.create`, which refuses it on web. */
const flash: CSSAnimationProperties = {
  animationName: { from: { opacity: 1 }, '99%': { opacity: 1 }, to: { opacity: 0 } },
  animationDuration: '400ms',
  animationTimingFunction: 'linear',
};

const styles = StyleSheet.create({
  block: {
    backgroundColor: Colors.yellow,
  },
  flash: {
    position: 'absolute',
    inset: 0,
    backgroundColor: Colors.ink,
    opacity: 0,
    pointerEvents: 'none',
  },
  content: {
    flexGrow: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: Spacing.two,
    padding: Spacing.two,
  },
  text: {
    fontFamily: Lexend.semiBold,
    fontSize: 18,
    lineHeight: 26,
  },
  figure: {
    alignItems: 'flex-end',
  },
  value: {
    maxWidth: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    alignItems: 'center',
    columnGap: Spacing.two,
  },
});
