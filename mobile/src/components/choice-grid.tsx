import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Colors, Lexend, Rounded, Spacing } from '@/constants/theme';

type ChoiceGridProps<T> = {
  /** What is chosen, for the screen readers. */
  label: string;
  options: readonly { value: T; label: string }[];
  /** `undefined` before the first choice. */
  selected: T | undefined;
  /** The rows share the height that is left. */
  isStretched?: boolean;
  onSelect: (value: T) => void;
};

/** Two columns of cells on the blue ground, large enough for a wet thumb. The selected one is white. */
export function ChoiceGrid<T extends string | null>({
  label,
  options,
  selected,
  isStretched = false,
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
            onPress={() => onSelect(option.value)}
            style={({ pressed }) => [
              styles.cell,
              // A long name doesn't fit in half of the width.
              fontScale > 1.3 && styles.cellWide,
              isSelected && styles.cellSelected,
              pressed && (isSelected ? styles.cellSelectedPressed : styles.cellPressed),
            ]}>
            <Text style={[styles.label, isSelected && styles.labelSelected]}>{option.label}</Text>
            {/* Always there, so that the label doesn't break differently when it is selected. */}
            <View style={styles.check}>
              {isSelected && (
                <Image
                  source={require('@/assets/images/check.svg')}
                  tintColor={Colors.blue}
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
    gap: 10,
  },
  gridStretched: {
    flexGrow: 1,
    alignContent: 'stretch',
  },
  cell: {
    ...Rounded.control,
    flexGrow: 1,
    // Two columns: three cells never fit.
    flexBasis: '40%',
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingLeft: Spacing.three,
    paddingRight: Spacing.two,
    paddingVertical: Spacing.two,
    backgroundColor: Colors.blueDeep,
  },
  cellWide: {
    flexBasis: '100%',
  },
  cellPressed: {
    backgroundColor: Colors.blueDeepPressed,
  },
  cellSelected: {
    backgroundColor: Colors.white,
  },
  cellSelectedPressed: {
    backgroundColor: Colors.whitePressed,
  },
  label: {
    flex: 1,
    color: Colors.white,
    fontFamily: Lexend.semiBold,
    fontSize: 17,
    lineHeight: 23,
  },
  labelSelected: {
    color: Colors.ink,
    fontFamily: Lexend.bold,
  },
  check: {
    width: 24,
    height: 24,
  },
});
