import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { AccountText } from '@/components/account-text';
import { FieldButton } from '@/components/field-button';
import { TextButton } from '@/components/text-button';
import { Colors, Lexend, Spacing } from '@/constants/theme';
import type { ProfileClub } from '@/profile/profile';

type ClubSectionProps = {
  club: ProfileClub | null;
  disabled: boolean;
  onOpenClub: (id: string) => void;
  /** Opens the search. */
  onChooseClub: () => void;
};

/** The club of the sailor, in the Profil screen (ADR 0029). */
export function ClubSection({ club, disabled, onOpenClub, onChooseClub }: ClubSectionProps) {
  const { t } = useTranslation();

  return (
    <View style={styles.section}>
      <Text style={styles.title} role="heading">
        {t('clubs.profile.title')}
      </Text>
      {club === null ? (
        <>
          <AccountText>{t('clubs.profile.intro')}</AccountText>
          <FieldButton
            label={t('clubs.profile.choose')}
            disabled={disabled}
            onPress={onChooseClub}
          />
        </>
      ) : (
        <>
          <Text style={styles.name}>{club.name}</Text>
          <FieldButton
            label={t('clubs.profile.open')}
            disabled={disabled}
            onPress={() => onOpenClub(club.id)}
          />
          <View style={styles.other}>
            <TextButton
              label={t('clubs.profile.search')}
              tone="ink"
              disabled={disabled}
              onPress={onChooseClub}
            />
          </View>
        </>
      )}
    </View>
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
  name: {
    color: Colors.ink,
    fontFamily: Lexend.bold,
    fontSize: 20,
    lineHeight: 28,
  },
  // The target of the action is as wide as its text.
  other: {
    alignItems: 'flex-start',
  },
});
