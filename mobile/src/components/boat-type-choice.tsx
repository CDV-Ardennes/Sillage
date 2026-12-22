import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Lexend, Spacing } from '@/constants/theme';
import { BOAT_TYPES, type BoatType } from '@/sessions/boat-types';

type BoatTypeChoiceProps = {
  selected: BoatType | null;
  onSelect: (boatType: BoatType) => void;
};

/** The boat types in two columns of cells, large enough for a wet thumb. */
export function BoatTypeChoice({ selected, onSelect }: BoatTypeChoiceProps) {
  const { t } = useTranslation();

  return (
    <View role="radiogroup" aria-label={t('speed.boatChoice.title')} style={styles.grid}>
      {BOAT_TYPES.map((boatType) => {
        const isSelected = boatType === selected;

        return (
          <Pressable
            key={boatType}
            role="radio"
            aria-checked={isSelected}
            onPress={() => onSelect(boatType)}
            style={({ pressed }) => [
              styles.cell,
              pressed && styles.cellPressed,
              isSelected && styles.cellSelected,
            ]}>
            <Text style={[styles.label, isSelected && styles.labelSelected]}>
              {t(`boatTypes.${boatType}`)}
            </Text>
            {/* Always there, so that the label doesn't break differently when it is selected. */}
            <View style={styles.check}>
              {isSelected && (
                <Image
                  source={require('@/assets/images/check.svg')}
                  tintColor={Colors.white}
                  style={styles.check}
                  accessible={false}
                />
              )}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexGrow: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    // The rows share the height that is left.
    alignContent: 'stretch',
    gap: Spacing.two,
  },
  cell: {
    flexGrow: 1,
    // Two columns: three cells never fit.
    flexBasis: '40%',
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingLeft: Spacing.two,
    paddingRight: Spacing.one,
    borderWidth: 4,
    borderColor: Colors.white,
    backgroundColor: Colors.white,
  },
  cellPressed: {
    backgroundColor: Colors.whitePressed,
  },
  cellSelected: {
    backgroundColor: Colors.ink,
  },
  label: {
    flex: 1,
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 18,
    lineHeight: 24,
  },
  labelSelected: {
    color: Colors.white,
  },
  check: {
    width: 24,
    height: 24,
  },
});
