import { useTranslation } from 'react-i18next';

import { logOut, retryAuth } from '@/auth/session';
import { AccountError } from '@/components/account-text';
import { AccountView } from '@/components/account-view';
import { BlockButton } from '@/components/block-button';
import { FieldButton } from '@/components/field-button';
import { useAction } from '@/hooks/use-action';

/** Logged in, but the phone has never received the profile, and can't reach the API. */
export function ProfileUnavailableScreen() {
  const { t } = useTranslation();
  const { running, error, run } = useAction(t('profile.screen.error'));

  return (
    <AccountView
      title={t('app.name')}
      field="white"
      action={
        <BlockButton
          label={t(running === 'retry' ? 'auth.unavailable.retrying' : 'auth.unavailable.retry')}
          tone="white"
          busy={running !== null}
          onPress={() => void run('retry', retryAuth)}
        />
      }>
      <AccountError>{error ?? t('auth.unavailable.message')}</AccountError>
      <FieldButton
        label={t(running === 'logOut' ? 'profile.screen.loggingOut' : 'profile.screen.logOut')}
        tone="soft"
        disabled={running !== null}
        onPress={() => void run('logOut', logOut)}
      />
    </AccountView>
  );
}
