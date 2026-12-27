import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { changeClub, quitClub } from '@/auth/session';
import { clubPath, fetchClub, type ClubDetail } from '@/clubs/clubs';
import { AccountError, AccountText } from '@/components/account-text';
import { AccountView } from '@/components/account-view';
import { FieldButton } from '@/components/field-button';
import { IconText } from '@/components/icon-text';
import { RankingsView } from '@/components/rankings-view';
import { ScreenHeader } from '@/components/screen-header';
import { Section } from '@/components/section';
import { Colors, Lexend } from '@/constants/theme';
import { useAction } from '@/hooks/use-action';
import { useAnswer } from '@/hooks/use-answer';
import { useAuth } from '@/hooks/use-auth';
import type { RecordsChoice } from '@/hooks/use-requested-records';
import type { ProfileClub } from '@/profile/profile';

type ClubScreenProps = { id: string; onBack: () => void };

/** The page of a club: what it is, then the rankings of its members (ADR 0029). */
export function ClubScreen({ id, onBack }: ClubScreenProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const auth = useAuth();
  /** Changes when the sailor joins or leaves: the number of members and the rankings are then loaded again. */
  const [version, setVersion] = useState(0);
  const [choice, setChoice] = useState<RecordsChoice>({
    view: 'speed',
    areaId: null,
    courseId: null,
  });
  const isLoggedIn = auth.status === 'loggedIn';
  const { status, answer: club, retry } = useAnswer(clubPath(id), fetchClub, isLoggedIn, version);
  const header = (
    <ScreenHeader size="large" action={{ label: t('clubs.back'), onPress: onBack }}>
      {t('clubs.page.title')}
    </ScreenHeader>
  );

  if (!isLoggedIn || club === null) {
    return (
      <AccountView title={header} field="white">
        {!isLoggedIn ? (
          <AccountText isStrong>{t('clubs.disabled')}</AccountText>
        ) : status === 'error' ? (
          <>
            <AccountError>{t('clubs.page.loadingError')}</AccountError>
            <FieldButton label={t('clubs.retry')} onPress={retry} />
          </>
        ) : (
          <AccountText isStrong>{t('clubs.page.loading')}</AccountText>
        )}
      </AccountView>
    );
  }

  return (
    <View style={[styles.screen, { paddingBottom: insets.bottom }]}>
      <StatusBar style="light" />
      <RankingsView
        header={
          <>
            {header}
            <ClubBlock
              club={club}
              ownClub={auth.profile.club}
              onChanged={() => setVersion((previous) => previous + 1)}
            />
          </>
        }
        clubId={id}
        version={version}
        choice={choice}
        onChange={(change) => setChoice((previous) => ({ ...previous, ...change }))}
      />
    </View>
  );
}

type ClubBlockProps = { club: ClubDetail; ownClub: ProfileClub | null; onChanged: () => void };

function ClubBlock({ club, ownClub, onChanged }: ClubBlockProps) {
  const { t } = useTranslation();
  const [isConfirming, setIsConfirming] = useState(false);
  const { running, error, clearError, run } = useAction(t('clubs.page.error'));
  const isBusy = running !== null;

  const join = async () => {
    if (await run('join', () => changeClub(club.id))) {
      setIsConfirming(false);
      onChanged();
    }
  };
  const leave = async () => {
    if (await run('leave', quitClub)) {
      onChanged();
    }
  };

  function actions() {
    if (ownClub?.id === club.id) {
      return (
        <>
          <IconText icon="check" look="state">
            {t('clubs.page.own')}
          </IconText>
          <FieldButton
            label={t(isBusy ? 'clubs.page.leaving' : 'clubs.page.leave')}
            tone="soft"
            disabled={isBusy}
            onPress={() => void leave()}
          />
        </>
      );
    }
    if (ownClub !== null && isConfirming) {
      return (
        <>
          <AccountText isStrong>
            {t('clubs.page.replaceWarning', { former: ownClub.name, next: club.name })}
          </AccountText>
          <FieldButton
            label={t(isBusy ? 'clubs.page.joining' : 'clubs.page.replace')}
            disabled={isBusy}
            onPress={() => void join()}
          />
          <FieldButton
            label={t('clubs.page.cancel')}
            tone="soft"
            disabled={isBusy}
            onPress={() => {
              clearError();
              setIsConfirming(false);
            }}
          />
        </>
      );
    }
    return (
      <FieldButton
        label={t(isBusy ? 'clubs.page.joining' : 'clubs.page.join')}
        disabled={isBusy}
        onPress={() => (ownClub === null ? void join() : setIsConfirming(true))}
      />
    );
  }

  return (
    <Section>
      {club.logoUrl !== null && (
        <Image
          source={{ uri: club.logoUrl }}
          contentFit="contain"
          contentPosition="left"
          style={styles.logo}
          // The name of the club is next to it.
          accessible={false}
        />
      )}
      <View>
        <Text style={styles.name} role="heading">
          {club.name}
        </Text>
        <AccountText>{club.town}</AccountText>
        <AccountText>{t('clubs.page.members', { number: club.members })}</AccountText>
      </View>
      {error !== null && <AccountError>{error}</AccountError>}
      {actions()}
    </Section>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.blue,
  },
  logo: {
    height: 96,
  },
  name: {
    color: Colors.ink,
    fontFamily: Lexend.bold,
    fontSize: 26,
    lineHeight: 34,
  },
});
