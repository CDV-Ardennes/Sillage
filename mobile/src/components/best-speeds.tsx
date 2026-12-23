import { useTranslation } from 'react-i18next';
import {
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type StyleProp,
  type TextStyle,
} from 'react-native';

import { Figure, figureWidth } from '@/components/figure';
import { BEST_DISTANCES_M } from '@/constants/best-speed';
import { Colors, Lexend, Spacing } from '@/constants/theme';
import { useUnits } from '@/hooks/use-units';
import type { BestSpeeds as Bests } from '@/speed/best';
import { formatBest, WIDEST_SPEED } from '@/speed/format';

type BestSpeedsProps = {
  bests: Bests;
  /** `large` for the result, two by two. `small` for the list, in one row. */
  size: 'large' | 'small';
};

const FIGURE_SIZE = { large: 44, small: 22 } as const;

/** The best average speeds of a finished session, `—` for a distance that wasn't reached. */
export function BestSpeeds({ bests, size }: BestSpeedsProps) {
  const { t } = useTranslation();
  const { fontScale } = useWindowDimensions();
  const units = useUnits();
  const figureSize = FIGURE_SIZE[size] * fontScale;

  return (
    <View style={[styles.block, size === 'large' && styles.blockLarge]}>
      {BEST_DISTANCES_M.map((meters) => {
        const distance = t(`speed.distances.${meters}`);
        const speed = formatBest(bests[meters], units);
        const label =
          bests[meters] === null
            ? t('speed.bests.unknown', { distance })
            : t('speed.bests.value', {
                distance,
                speed,
                unit: t(`units.${units}.spokenSpeed`),
              });

        return (
          <View
            key={meters}
            accessible
            accessibilityLabel={label}
            // The value goes to the next line when the text is too large.
            style={[
              size === 'large' ? styles.cellLarge : styles.cellSmall,
              { minWidth: figureWidth(WIDEST_SPEED[units], figureSize) },
            ]}>
            <Text style={size === 'large' ? styles.distanceLarge : styles.distanceSmall}>
              {distance}
            </Text>
            <Figure text={speed} size={figureSize} color={Colors.ink} accessibilityLabel={label} />
          </View>
        );
      })}
    </View>
  );
}

type BestSpeedsCaptionProps = { style: StyleProp<TextStyle> };

/** The sentence above the best speeds: it has their unit. */
export function BestSpeedsCaption({ style }: BestSpeedsCaptionProps) {
  const { t } = useTranslation();
  const units = useUnits();

  return (
    <Text
      style={style}
      accessibilityLabel={t('speed.bests.caption', { unit: t(`units.${units}.spokenSpeed`) })}>
      {t('speed.bests.caption', { unit: t(`units.${units}.speed`) })}
    </Text>
  );
}

const styles = StyleSheet.create({
  block: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: Spacing.two,
    rowGap: Spacing.one,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    backgroundColor: Colors.yellow,
  },
  blockLarge: {
    rowGap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
  },
  cellLarge: {
    flexGrow: 1,
    flexBasis: '40%',
  },
  cellSmall: {
    flexGrow: 1,
    flexBasis: 0,
  },
  distanceLarge: {
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 18,
    lineHeight: 26,
  },
  distanceSmall: {
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 14,
    lineHeight: 20,
  },
});
