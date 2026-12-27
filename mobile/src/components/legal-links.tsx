import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AccountError } from '@/components/account-text';
import { Row, RowGroup } from '@/components/rows';
import { Section } from '@/components/section';
import { TextButton } from '@/components/text-button';
import { Spacing } from '@/constants/theme';
import { useAction } from '@/hooks/use-action';
import { openLegalPage, type LegalPage } from '@/legal/pages';

/** The pages that a sailor accepts at the login, on the blue ground. They open in the browser (ADR 0030). */
export function LegalLinks() {
  const { t } = useTranslation();
  const { error, run } = useAction(t('legal.error'));

  return (
    <View style={styles.links}>
      {(['terms', 'privacy'] as const).map((page) => (
        <TextButton
          key={page}
          label={t(`legal.pages.${page}`)}
          look="underlined"
          role="link"
          onPress={() => void run(page, () => openLegalPage(page))}
        />
      ))}
      {error !== null && <AccountError tone="white">{error}</AccountError>}
    </View>
  );
}

const PAGES: readonly LegalPage[] = ['notice', 'terms', 'privacy'];

/** The legal pages, in the Profil screen. */
export function LegalSection() {
  const { t } = useTranslation();
  const { error, run } = useAction(t('legal.error'));

  return (
    <Section title={t('legal.profile.title')}>
      <RowGroup ground="white">
        {PAGES.map((page) => (
          <Row
            key={page}
            ground="white"
            icon="external"
            role="link"
            label={t(`legal.pages.${page}`)}
            onPress={() => void run(page, () => openLegalPage(page))}
          />
        ))}
      </RowGroup>
      {error !== null && <AccountError>{error}</AccountError>}
    </Section>
  );
}

const styles = StyleSheet.create({
  // The targets are as wide as their texts. They are 48 px high and don't overlap.
  links: {
    alignItems: 'flex-start',
    gap: Spacing.three,
    paddingVertical: Spacing.two,
  },
});
