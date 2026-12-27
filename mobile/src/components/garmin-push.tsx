import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Pressable, StyleSheet, Text } from 'react-native';

import { AccountError, AccountText } from '@/components/account-text';
import { FieldButton } from '@/components/field-button';
import { TextButton } from '@/components/text-button';
import { Toggle } from '@/components/toggle';
import { Colors, Lexend, Rounded, Spacing } from '@/constants/theme';
import { useAction } from '@/hooks/use-action';
import { useIsPushOn } from '@/hooks/use-push';
import { turnPushOff, turnPushOn } from '@/push/device';

type GarminPushProps = {
  /** The sailor has just connected Garmin: the choice is a question, until they answer. */
  isOffered: boolean;
  disabled: boolean;
  onAnswer: () => void;
};

/** The choice to be notified of the new activities of Garmin, on this phone (ADR 0033). */
export function GarminPush({ isOffered, disabled, onAnswer }: GarminPushProps) {
  const { t } = useTranslation();
  const isOn = useIsPushOn();
  const [isRefused, setIsRefused] = useState(false);
  const { running, error, run } = useAction(t('garmin.push.error'));
  const isBusy = disabled || running !== null;

  const turnOn = async () => {
    setIsRefused(!(await turnPushOn()));
    onAnswer();
  };

  if (isOffered && !isOn) {
    return (
      <>
        <AccountText isAnnounced>{t('garmin.push.offer')}</AccountText>
        {error !== null && <AccountError>{error}</AccountError>}
        <FieldButton
          label={t('garmin.push.accept')}
          disabled={isBusy}
          onPress={() => void run('on', turnOn)}
        />
        <TextButton
          label={t('garmin.push.later')}
          look="blue"
          disabled={isBusy}
          onPress={onAnswer}
        />
      </>
    );
  }

  return (
    <>
      <Pressable
        role="switch"
        aria-checked={isOn}
        aria-disabled={isBusy}
        aria-label={t('garmin.push.label')}
        disabled={isBusy}
        onPress={() => {
          setIsRefused(false);
          void run('change', isOn ? turnPushOff : turnOn);
        }}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
        <Text style={styles.label}>{t('garmin.push.label')}</Text>
        <Toggle isOn={isOn} />
      </Pressable>
      {error !== null && <AccountError>{error}</AccountError>}
      {isRefused && !isOn && (
        <>
          <AccountText isAnnounced>{t('garmin.push.refused')}</AccountText>
          <FieldButton
            label={t('garmin.push.openSettings')}
            onPress={() => void Linking.openSettings()}
          />
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    ...Rounded.cell,
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    marginHorizontal: -Spacing.two,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.two,
  },
  pressed: {
    backgroundColor: Colors.blueSoft,
  },
  label: {
    flex: 1,
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 17,
    lineHeight: 25,
  },
});
