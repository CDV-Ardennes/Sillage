import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { Row, RowGroup } from '@/components/rows';
import { Colors, Lexend, Spacing } from '@/constants/theme';
import type { GarminState } from '@/garmin/sync';

export type GarminLineProps = {
  status: GarminState['status'];
  offeredCount: number;
  ignoredCount: number;
  /** Nothing is read nor imported during a measurement. */
  isMeasuring: boolean;
  /** The ignored activities are coming back. */
  isRestoring: boolean;
  /** They couldn't come back. */
  hasRestoreError: boolean;
  /** The sailor has asked for the last reading: its failure is told. At launch, a missing network isn't. */
  isAsked: boolean;
  onOpen: () => void;
  onShowIgnored: () => void;
  onSync: () => void;
};

/** What Garmin has for the sailor, over their sessions. Only when they are connected. */
export function GarminLine({
  status,
  offeredCount,
  ignoredCount,
  isMeasuring,
  isRestoring,
  hasRestoreError,
  isAsked,
  onOpen,
  onShowIgnored,
  onSync,
}: GarminLineProps) {
  const { t } = useTranslation();
  const isSyncing = status === 'syncing';
  const error = hasRestoreError
    ? t('garmin.sessions.showIgnoredError')
    : isAsked && (status === 'offline' || status === 'failed')
      ? t(`garmin.sessions.${status}`)
      : null;

  return (
    <View style={styles.block}>
      <RowGroup ground="blue">
        {offeredCount > 0 && (
          <Row
            ground="blue"
            label={t('garmin.sessions.offered', { number: offeredCount })}
            disabled={isMeasuring}
            onPress={onOpen}
          />
        )}
        <Row
          ground="blue"
          icon="sync"
          label={t(isSyncing && isAsked ? 'garmin.sessions.syncing' : 'garmin.sessions.sync')}
          accessibilityLabel={t('garmin.sessions.syncLabel')}
          disabled={isSyncing || isMeasuring}
          onPress={onSync}
        />
        {offeredCount === 0 && ignoredCount > 0 && (
          <Row
            ground="blue"
            label={t('garmin.sessions.showIgnored')}
            disabled={isRestoring || isMeasuring}
            onPress={onShowIgnored}
          />
        )}
      </RowGroup>
      {error !== null && (
        <Text style={styles.error} role="alert">
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: Spacing.two,
  },
  error: {
    color: Colors.white,
    fontFamily: Lexend.semiBold,
    fontSize: 17,
    lineHeight: 26,
  },
});
