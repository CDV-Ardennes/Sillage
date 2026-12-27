import { useTranslation } from 'react-i18next';

import { ChoiceCells } from '@/components/records-choices';
import { Section } from '@/components/section';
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
    <Section title={t('units.profile.title')}>
      <ChoiceCells
        label={t('units.profile.title')}
        options={UNITS.map((units) => ({
          value: units,
          label: t(`units.${units}.choice`),
          spokenLabel: t(`units.${units}.spokenChoice`),
        }))}
        selected={selected}
        ground="white"
        onSelect={setUnits}
      />
    </Section>
  );
}
