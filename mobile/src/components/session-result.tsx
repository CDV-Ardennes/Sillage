import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { BestSpeeds, BestSpeedsCaption } from '@/components/best-speeds';
import { FieldButton } from '@/components/field-button';
import { Figure } from '@/components/figure';
import { Colors, Lexend, Spacing } from '@/constants/theme';
import { formatDuration } from '@/speed/format';
import type { SessionResult as Result } from '@/speed/types';

/** The session that just stopped, in place of the live speed. */
export function SessionResult({ result, onClose }: { result: Result; onClose: () => void }) {
  const { t } = useTranslation();
  const { fontScale } = useWindowDimensions();
  const duration = formatDuration(result.durationMs);

  return (
    <View style={styles.field}>
      <View style={styles.header}>
        <Text style={styles.boatType}>{t(`boatTypes.${result.boatType}`)}</Text>
        <Figure
          text={duration}
          size={28 * fontScale}
          color={Colors.ink}
          accessibilityLabel={t('speed.screen.durationLabel', { duration })}
        />
      </View>
      <View>
        <BestSpeedsCaption style={styles.caption} />
        <BestSpeeds bests={result.bests} size="large" />
      </View>
      <View style={styles.footer}>
        <Text style={styles.outcome} role={result.outcome === 'saved' ? undefined : 'alert'}>
          {t(`speed.result.${result.outcome}`)}
        </Text>
        <FieldButton label={t('speed.result.close')} onPress={onClose} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexGrow: 1,
    gap: Spacing.three,
    paddingVertical: Spacing.three,
    backgroundColor: Colors.white,
  },
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: Spacing.three,
    paddingHorizontal: Spacing.four,
  },
  boatType: {
    flexShrink: 1,
    color: Colors.ink,
    fontFamily: Lexend.bold,
    fontSize: 28,
    lineHeight: 36,
  },
  caption: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.two,
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 18,
    lineHeight: 26,
  },
  footer: {
    flexGrow: 1,
    justifyContent: 'space-between',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
  },
  outcome: {
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 18,
    lineHeight: 26,
  },
});
