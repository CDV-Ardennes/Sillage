import { useTranslation } from 'react-i18next';

import { AccountText } from '@/components/account-text';
import { FieldButton } from '@/components/field-button';
import { Row, RowGroup } from '@/components/rows';
import { Section } from '@/components/section';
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

  if (club === null) {
    return (
      <Section title={t('clubs.profile.title')}>
        <AccountText>{t('clubs.profile.intro')}</AccountText>
        <FieldButton label={t('clubs.profile.choose')} disabled={disabled} onPress={onChooseClub} />
      </Section>
    );
  }

  return (
    <Section title={t('clubs.profile.title')}>
      <RowGroup ground="white">
        <Row
          ground="white"
          label={club.name}
          detail={t('clubs.profile.open')}
          disabled={disabled}
          onPress={() => onOpenClub(club.id)}
        />
        <Row
          ground="white"
          label={t('clubs.profile.search')}
          disabled={disabled}
          onPress={onChooseClub}
        />
      </RowGroup>
    </Section>
  );
}
