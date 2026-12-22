import { useTranslation } from 'react-i18next';

import { ChoiceGrid } from '@/components/choice-grid';
import type { BoatType } from '@/sessions/boat-types';

type BoatTypeChoiceProps<T extends BoatType> = {
  boatTypes: readonly T[];
  selected: T | null;
  onSelect: (boatType: T) => void;
};

/** The boat types share the height of the screen. */
export function BoatTypeChoice<T extends BoatType>({
  boatTypes,
  selected,
  onSelect,
}: BoatTypeChoiceProps<T>) {
  const { t } = useTranslation();

  return (
    <ChoiceGrid
      label={t('speed.boatChoice.title')}
      options={boatTypes.map((boatType) => ({
        value: boatType,
        label: t(`boatTypes.${boatType as BoatType}`),
      }))}
      selected={selected ?? undefined}
      isStretched
      onSelect={onSelect}
    />
  );
}
