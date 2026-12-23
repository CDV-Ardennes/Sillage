import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { ChoiceGrid } from '@/components/choice-grid';
import { Colors, Lexend, Spacing } from '@/constants/theme';
import { useUnits } from '@/hooks/use-units';
import { UNITS } from '@/units/types';
import { isUnitsChoiceSupported, setUnits } from '@/units/units';

/** The units of the speeds and the distances, in the Profil screen (ADR 0032). */
export function UnitsSection() {
  const { t } = useTranslation();
  const selected = useUnits();

  if (!isUnitsChoiceSupported) {
    return null;
  }

  return (
    <View style={styles.section}>
      <Text style={styles.title} role="heading">
        {t('units.profile.title')}
      </Text>
      <ChoiceGrid
        label={t('units.profile.title')}
        options={UNITS.map((units) => ({
          value: units,
          label: t(`units.${units}.choice`),
          spokenLabel: t(`units.${units}.spokenChoice`),
        }))}
        selected={selected}
        isOnWhite
        onSelect={setUnits}
      />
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
});
