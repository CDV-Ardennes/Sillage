import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { ApiError } from '@/api/client';
import { changeNickname, deleteAccount, logOut } from '@/auth/session';
import { AccountError, AccountText } from '@/components/account-text';
import { AccountView } from '@/components/account-view';
import { BlockButton } from '@/components/block-button';
import { ClubSection } from '@/components/club-section';
import { FieldButton } from '@/components/field-button';
import { GarminSection } from '@/components/garmin-section';
import { LegalSection } from '@/components/legal-links';
import { NicknameField } from '@/components/nickname-field';
import { Section } from '@/components/section';
import { TextButton } from '@/components/text-button';
import { UnitsSection } from '@/components/units-section';
import { Colors, Lexend } from '@/constants/theme';
import { useAction } from '@/hooks/use-action';
import { useAuth } from '@/hooks/use-auth';
import type { Profile } from '@/profile/profile';

type ProfileScreenProps = {
  isFocused?: boolean;
  onOpenClub: (id: string) => void;
  /** Opens the search of a club. */
  onChooseClub: () => void;
};

export function ProfileScreen({ isFocused = true, ...navigation }: ProfileScreenProps) {
  const { t } = useTranslation();
  const auth = useAuth();

  if (auth.status !== 'loggedIn') {
    return (
      <AccountView
        title={t('profile.screen.title')}
        field="sections"
        hasTabBar
        isFocused={isFocused}>
        <Section>
          <AccountText isStrong>{t('profile.screen.disabled')}</AccountText>
        </Section>
        <UnitsSection />
      </AccountView>
    );
  }

  return <ProfileView profile={auth.profile} isFocused={isFocused} {...navigation} />;
}

type ProfileViewProps = Required<ProfileScreenProps> & { profile: Profile };

function ProfileView({
  profile: { nickname, club },
  isFocused,
  onOpenClub,
  onChooseClub,
}: ProfileViewProps) {
  const { t } = useTranslation();
  const [mode, setMode] = useState<'view' | 'edit' | 'delete'>('view');
  const [draft, setDraft] = useState(nickname);
  const { running, error, clearError, run } = useAction((reason) =>
    t(
      // The API can't delete the account without Garmin (ADR 0028). Nothing else answers 503.
      reason instanceof ApiError && reason.status === 503
        ? 'profile.screen.deleteGarminError'
        : 'profile.screen.error',
    ),
  );
  const isBusy = running !== null;

  const open = (next: 'view' | 'edit' | 'delete') => {
    clearError();
    setDraft(nickname);
    setMode(next);
  };
  const save = async () => {
    if (await run('save', () => changeNickname(draft))) {
      setMode('view');
    }
  };

  if (mode === 'edit') {
    return (
      <AccountView
        title={t('profile.screen.title')}
        field="white"
        hasTabBar
        isFocused={isFocused}
        action={
          <BlockButton
            label={t(isBusy ? 'profile.screen.saving' : 'profile.screen.save')}
            tone="white"
            busy={isBusy}
            onPress={() => void save()}
          />
        }>
        <NicknameField
          value={draft}
          error={error}
          editable={!isBusy}
          onChange={setDraft}
          onSubmit={() => void save()}
        />
        <FieldButton
          label={t('profile.screen.cancel')}
          tone="soft"
          disabled={isBusy}
          onPress={() => open('view')}
        />
      </AccountView>
    );
  }

  if (mode === 'delete') {
    return (
      <AccountView
        title={t('profile.screen.delete')}
        field="white"
        hasTabBar
        isFocused={isFocused}
        // The safe choice is at the place of the main action.
        action={
          <BlockButton
            label={t('profile.screen.cancel')}
            tone="white"
            busy={isBusy}
            onPress={() => open('view')}
          />
        }>
        <AccountText isStrong>{t('profile.screen.deleteWarning')}</AccountText>
        {error !== null && <AccountError>{error}</AccountError>}
        <FieldButton
          label={t(isBusy ? 'profile.screen.deleting' : 'profile.screen.confirmDelete')}
          tone="soft"
          disabled={isBusy}
          onPress={() => void run('delete', deleteAccount)}
        />
      </AccountView>
    );
  }

  return (
    <AccountView title={t('profile.screen.title')} field="sections" hasTabBar isFocused={isFocused}>
      <Section>
        <View>
          <AccountText>{t('profile.nickname.label')}</AccountText>
          <Text style={styles.nickname}>{nickname}</Text>
        </View>
        <AccountText>{t('profile.screen.visibility')}</AccountText>
        <FieldButton
          label={t('profile.screen.change')}
          tone="soft"
          disabled={isBusy}
          onPress={() => open('edit')}
        />
      </Section>
      <ClubSection
        club={club}
        disabled={isBusy}
        onOpenClub={onOpenClub}
        onChooseClub={onChooseClub}
      />
      <GarminSection disabled={isBusy} />
      <UnitsSection />
      <LegalSection />
      {error !== null && <AccountError tone="white">{error}</AccountError>}
      <FieldButton
        label={t(isBusy ? 'profile.screen.loggingOut' : 'profile.screen.logOut')}
        tone="deep"
        disabled={isBusy}
        onPress={() => void run('logOut', logOut)}
      />
      <View style={styles.delete}>
        <TextButton
          label={t('profile.screen.delete')}
          look="underlined"
          disabled={isBusy}
          onPress={() => open('delete')}
        />
      </View>
    </AccountView>
  );
}

const styles = StyleSheet.create({
  nickname: {
    color: Colors.ink,
    fontFamily: Lexend.bold,
    fontSize: 32,
    lineHeight: 40,
  },
  delete: {
    alignItems: 'center',
  },
});
