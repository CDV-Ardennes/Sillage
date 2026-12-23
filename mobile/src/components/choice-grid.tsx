import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Colors, Lexend, Spacing } from '@/constants/theme';

type ChoiceGridProps<T> = {
  /** What is chosen, for the screen readers. */
  label: string;
  /** `spokenLabel` is for the screen readers, when the label has a symbol. */
  options: readonly { value: T; label: string; spokenLabel?: string }[];
  /** `undefined` before the first choice. */
  selected: T | undefined;
  /** The rows share the height that is left. */
  isStretched?: boolean;
  /** In a white field: the cells have an ink edge. The field is narrow, so they go in one column with a large text. */
  isOnWhite?: boolean;
  onSelect: (value: T) => void;
};

/** Two columns of cells, large enough for a wet thumb. */
export function ChoiceGrid<T extends string | null>({
  label,
  options,
  selected,
  isStretched = false,
  isOnWhite = false,
  onSelect,
}: ChoiceGridProps<T>) {
  const { fontScale } = useWindowDimensions();

  return (
    <View
      role="radiogroup"
      aria-label={label}
      style={[styles.grid, isStretched && styles.gridStretched]}>
      {options.map((option) => {
        const isSelected = option.value === selected;

        return (
          <Pressable
            key={option.value}
            role="radio"
            aria-checked={isSelected}
            aria-label={option.spokenLabel}
            onPress={() => onSelect(option.value)}
            style={({ pressed }) => [
              styles.cell,
              isOnWhite && styles.cellOnWhite,
              isOnWhite && fontScale > 1.2 && styles.cellWide,
              pressed && styles.cellPressed,
              isSelected && styles.cellSelected,
            ]}>
            <Text style={[styles.label, isSelected && styles.labelSelected]}>{option.label}</Text>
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
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  gridStretched: {
    flexGrow: 1,
    alignContent: 'stretch',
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
  cellOnWhite: {
    borderColor: Colors.ink,
  },
  cellWide: {
    flexBasis: '100%',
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
