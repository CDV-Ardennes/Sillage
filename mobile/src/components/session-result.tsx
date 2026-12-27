import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { BestSpeeds, BestSpeedsCaption } from '@/components/best-speeds';
import { FieldButton } from '@/components/field-button';
import { Figure } from '@/components/figure';
import { IconText } from '@/components/icon-text';
import { Colors, Lexend, Rounded, Spacing } from '@/constants/theme';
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
          size={26 * fontScale}
          color={Colors.slate}
          accessibilityLabel={t('speed.screen.durationLabel', { duration })}
        />
      </View>
      <View>
        <BestSpeedsCaption style={styles.caption} />
        <View style={styles.bests}>
          <BestSpeeds bests={result.bests} size="large" />
        </View>
      </View>
      <View style={styles.footer}>
        <View style={styles.outcome}>
          {result.outcome === 'saved' ? (
            <IconText icon="check" look="state">
              {t('speed.result.saved')}
            </IconText>
          ) : (
            <Text style={styles.problem} role="alert">
              {t(`speed.result.${result.outcome}`)}
            </Text>
          )}
        </View>
        <FieldButton label={t('speed.result.close')} tone="soft" onPress={onClose} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    ...Rounded.field,
    flexGrow: 1,
    gap: Spacing.two,
    paddingTop: Spacing.three,
    paddingBottom: 12,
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
    fontSize: 26,
    lineHeight: 34,
  },
  caption: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.two,
    color: Colors.slate,
    fontFamily: Lexend.medium,
    fontSize: 16,
    lineHeight: 24,
  },
  bests: {
    paddingHorizontal: 12,
  },
  footer: {
    flexGrow: 1,
    justifyContent: 'space-between',
    gap: Spacing.three,
    paddingTop: Spacing.two,
    paddingHorizontal: 12,
  },
  outcome: {
    paddingHorizontal: 12,
  },
  problem: {
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 18,
    lineHeight: 26,
  },
});
