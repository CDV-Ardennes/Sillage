import { useTranslation } from 'react-i18next';
import { StyleSheet, Text } from 'react-native';

import { logIn } from '@/auth/session';
import { AccountError } from '@/components/account-text';
import { AccountView } from '@/components/account-view';
import { AppLogo } from '@/components/app-logo';
import { BlockButton } from '@/components/block-button';
import { PublisherLogo } from '@/components/publisher-logo';
import { Colors, Lexend, Spacing } from '@/constants/theme';
import { useAction } from '@/hooks/use-action';

export function LoginScreen() {
  const { t } = useTranslation();
  const { running, error, run } = useAction(t('auth.login.error'));

  return (
    <AccountView
      title={<AppLogo />}
      field={error === null ? 'hollow' : 'white'}
      action={
        <BlockButton
          label={t(running === null ? 'auth.login.submit' : 'auth.login.submitting')}
          tone="white"
          busy={running !== null}
          onPress={() => void run('login', logIn)}
        />
      }>
      {error === null ? (
        <>
          <Text style={styles.welcome}>{t('auth.login.welcome')}</Text>
          <PublisherLogo />
        </>
      ) : (
        <AccountError>{error}</AccountError>
      )}
    </AccountView>
  );
}

const styles = StyleSheet.create({
  welcome: {
    padding: Spacing.four,
    color: Colors.white,
    fontFamily: Lexend.bold,
    fontSize: 36,
    lineHeight: 45,
  },
});
