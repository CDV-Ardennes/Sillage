import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { ApiError } from '@/api/client';
import { AccountError, AccountText } from '@/components/account-text';
import { FieldButton } from '@/components/field-button';
import { GarminPush } from '@/components/garmin-push';
import { Colors, Lexend, Spacing } from '@/constants/theme';
import { connect, disconnect, GarminRefusedError } from '@/garmin/connection';
import { setConnection, syncGarmin } from '@/garmin/sync';
import { useAction } from '@/hooks/use-action';
import { useGarmin } from '@/hooks/use-garmin';
import { canOfferPush, isPushSupported } from '@/push/device';

/** The connection to Garmin, in the Profil screen (ADR 0028). */
export function GarminSection({ disabled }: { disabled: boolean }) {
  const { t } = useTranslation();
  const { connection, status } = useGarmin();
  const [isPushOffered, setIsPushOffered] = useState(false);
  const { running, error, clearError, run } = useAction((reason) => {
    if (reason instanceof GarminRefusedError) {
      return t('garmin.profile.refused');
    }
    const code = reason instanceof ApiError ? reason.status : null;

    return t(
      code === 409
        ? 'garmin.profile.alreadyUsed'
        : code === 503
          ? 'garmin.profile.garminUnavailable'
          : 'garmin.profile.error',
    );
  });
  const isBusy = disabled || running !== null;

  if (connection === null) {
    // Nothing before the first answer, which comes soon after the launch.
    return status === 'offline' || status === 'failed' ? (
      <View style={styles.section}>
        <Title />
        <AccountText>{t('garmin.profile.unknown')}</AccountText>
        <FieldButton
          label={t('garmin.profile.retry')}
          disabled={disabled}
          onPress={() => void syncGarmin()}
        />
      </View>
    ) : null;
  }

  const start = async () => {
    const next = await connect();
    if (next !== null) {
      const isOffered = next.isConnected && (await canOfferPush().catch(() => false));
      setIsPushOffered(isOffered);
      setConnection(next);
      void syncGarmin();
    }
  };
  const stop = async () => {
    await disconnect();
    setConnection({ isConnected: false, sharesActivities: false });
  };

  return (
    <View style={styles.section}>
      <Title />
      {connection.isConnected ? (
        <Text style={styles.connected}>{t('garmin.profile.connected')}</Text>
      ) : (
        <AccountText>{t('garmin.profile.intro')}</AccountText>
      )}
      {connection.isConnected && !connection.sharesActivities ? (
        <AccountText>{t('garmin.profile.notShared')}</AccountText>
      ) : (
        <AccountText>{t('garmin.profile.onlyNew')}</AccountText>
      )}
      {connection.isConnected && isPushSupported() && (
        <GarminPush
          isOffered={isPushOffered}
          disabled={isBusy}
          onAnswer={() => setIsPushOffered(false)}
        />
      )}
      {error !== null && <AccountError>{error}</AccountError>}
      {connection.isConnected ? (
        <FieldButton
          label={t(running === null ? 'garmin.profile.disconnect' : 'garmin.profile.disconnecting')}
          disabled={isBusy}
          onPress={() => void run('disconnect', stop)}
        />
      ) : (
        <FieldButton
          label={t(running === null ? 'garmin.profile.connect' : 'garmin.profile.connecting')}
          disabled={isBusy}
          onPress={() => {
            clearError();
            void run('connect', start);
          }}
        />
      )}
    </View>
  );
}

function Title() {
  const { t } = useTranslation();

  return (
    <Text style={styles.title} role="heading">
      {t('garmin.profile.title')}
    </Text>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.three,
    paddingTop: Spacing.three,
  },
  title: {
    color: Colors.ink,
    fontFamily: Lexend.bold,
    fontSize: 28,
    lineHeight: 36,
  },
  connected: {
    color: Colors.ink,
    fontFamily: Lexend.bold,
    fontSize: 20,
    lineHeight: 28,
  },
});
