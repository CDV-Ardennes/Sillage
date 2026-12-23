import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { AccountError } from '@/components/account-text';
import { TextButton } from '@/components/text-button';
import { Colors, Lexend, Spacing } from '@/constants/theme';
import { useAction } from '@/hooks/use-action';
import { openLegalPage, type LegalPage } from '@/legal/pages';

type LegalLinksProps = {
  pages: readonly LegalPage[];
  /** `white` on the blue ground, `ink` on a white block. */
  tone: 'white' | 'ink';
};

/** Links to the legal pages, which open in the browser (ADR 0030). */
export function LegalLinks({ pages, tone }: LegalLinksProps) {
  const { t } = useTranslation();
  const { error, run } = useAction(t('legal.error'));

  return (
    <View style={styles.links}>
      {pages.map((page) => (
        <TextButton
          key={page}
          label={t(`legal.pages.${page}`)}
          tone={tone}
          role="link"
          onPress={() => void run(page, () => openLegalPage(page))}
        />
      ))}
      {error !== null && <AccountError tone={tone}>{error}</AccountError>}
    </View>
  );
}

/** The legal pages, in the Profil screen. */
export function LegalSection() {
  const { t } = useTranslation();

  return (
    <View style={styles.section}>
      <Text style={styles.title} role="heading">
        {t('legal.profile.title')}
      </Text>
      <LegalLinks pages={['notice', 'terms', 'privacy']} tone="ink" />
    </View>
  );
}

const styles = StyleSheet.create({
  // The targets are as wide as their texts. They are 48 px high and don't overlap.
  links: {
    alignItems: 'flex-start',
    gap: Spacing.three,
    paddingVertical: Spacing.two,
  },
  section: {
    gap: Spacing.two,
    paddingTop: Spacing.three,
  },
  title: {
    color: Colors.ink,
    fontFamily: Lexend.bold,
    fontSize: 28,
    lineHeight: 36,
  },
});
