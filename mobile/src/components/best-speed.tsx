import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { type CSSAnimationProperties, useReducedMotion } from 'react-native-reanimated';

import { Figure, figureWidth } from '@/components/figure';
import { Colors, Lexend, Rounded, Spacing } from '@/constants/theme';
import { useUnits } from '@/hooks/use-units';
import { formatBest, WIDEST_SPEED } from '@/speed/format';

/** Width of « Meilleure », so that the label breaks before the value has to go under it. */
const LABEL_WIDTH = 88;

type BestContentProps = {
  speed: string;
  color: string;
  /** Of the label and of the unit. */
  textColor: string;
  accessibilityLabel: string;
};

function BestContent({ speed, color, textColor, accessibilityLabel }: BestContentProps) {
  const { t } = useTranslation();
  const { fontScale } = useWindowDimensions();
  const units = useUnits();
  const size = 36 * fontScale;

  return (
    <View accessible accessibilityLabel={accessibilityLabel} style={styles.content}>
      <Text
        style={[
          styles.text,
          { color: textColor, flexGrow: 1, flexBasis: LABEL_WIDTH * fontScale },
        ]}>
        {t('speed.screen.best100')}
      </Text>
      <View style={styles.value}>
        {/* As wide as the widest speed: a new digit doesn't move the label. */}
        <View style={[styles.figure, { minWidth: figureWidth(WIDEST_SPEED[units], size) }]}>
          <Figure text={speed} size={size} color={color} accessibilityLabel={accessibilityLabel} />
        </View>
        <Text style={[styles.text, { color: textColor }]}>{t(`units.${units}.speed`)}</Text>
      </View>
    </View>
  );
}

/** The best average speed over 100 m of the session. It flashes inverted when it gets better. */
export function BestSpeed({ speedKn }: { speedKn: number | null }) {
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const units = useUnits();
  const speed = formatBest(speedKn, units);
  const [shown, setShown] = useState({ speed, units, changes: 0 });
  const accessibilityLabel =
    speedKn === null
      ? t('speed.screen.unknownBest100')
      : t('speed.screen.best100Label', { speed, unit: t(`units.${units}.spokenSpeed`) });

  // Another unit changes the text, but the best is the same.
  if (speed !== shown.speed || units !== shown.units) {
    setShown({ speed, units, changes: shown.changes + (units === shown.units ? 1 : 0) });
  }

  return (
    <View style={styles.block}>
      <BestContent
        speed={speed}
        color={Colors.ink}
        textColor={Colors.yellowInk}
        accessibilityLabel={accessibilityLabel}
      />
      {speedKn !== null && !reduceMotion && (
        // The key restarts the flash for each new value on the screen.
        <Animated.View
          key={shown.changes}
          testID="best-flash"
          aria-hidden
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[styles.flash, flash]}>
          <BestContent
            speed={speed}
            color={Colors.yellow}
            textColor={Colors.yellow}
            accessibilityLabel=""
          />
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
    ...Rounded.block,
    overflow: 'hidden',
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
    minHeight: 72,
    paddingHorizontal: 20,
    paddingVertical: Spacing.two,
  },
  text: {
    fontFamily: Lexend.semiBold,
    fontSize: 17,
    lineHeight: 24,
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
