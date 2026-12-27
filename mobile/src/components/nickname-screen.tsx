import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { chooseNickname, logOut } from '@/auth/session';
import { AccountText } from '@/components/account-text';
import { AccountView } from '@/components/account-view';
import { BlockButton } from '@/components/block-button';
import { FieldButton } from '@/components/field-button';
import { NicknameField } from '@/components/nickname-field';
import { useAction } from '@/hooks/use-action';

/** The first login: the profile is created with the nickname. */
export function NicknameScreen() {
  const { t } = useTranslation();
  const [nickname, setNickname] = useState('');
  const { running, error, run } = useAction(t('profile.screen.error'));
  const submit = () => void run('submit', () => chooseNickname(nickname));

  return (
    <AccountView
      title={t('auth.nickname.title')}
      field="white"
      action={
        <BlockButton
          label={t(running === 'submit' ? 'auth.nickname.submitting' : 'auth.nickname.submit')}
          tone="white"
          busy={running !== null}
          onPress={submit}
        />
      }>
      <NicknameField
        value={nickname}
        error={error}
        editable={running === null}
        onChange={setNickname}
        onSubmit={submit}
      />
      <AccountText>{t('auth.nickname.explanation')}</AccountText>
      {/* For a login with the wrong account. */}
      <FieldButton
        label={t(running === 'logOut' ? 'profile.screen.loggingOut' : 'profile.screen.logOut')}
        tone="soft"
        disabled={running !== null}
        onPress={() => void run('logOut', logOut)}
      />
    </AccountView>
  );
}
