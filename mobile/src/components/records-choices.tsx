import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Row } from '@/components/rows';
import { ScreenHeader } from '@/components/screen-header';
import { Colors, Gutter, Lexend, MaxFieldWidth, Rounded, Spacing } from '@/constants/theme';

type ChoiceViewProps = { title: string; onCancel: () => void; children: ReactNode };

/** A choice takes the whole screen, and a tap on a cell closes it. */
export function ChoiceView({ title, onCancel, children }: ChoiceViewProps) {
  const { t } = useTranslation();

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <ScrollView alwaysBounceVertical={false} contentContainerStyle={styles.choice}>
        <ScreenHeader
          size="small"
          action={{ label: t('records.screen.cancel'), onPress: onCancel }}>
          {title}
        </ScreenHeader>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

type ChoiceRowProps = { name: string; value: string; onPress: () => void };

/** The name of a choice and its value, in a `RowGroup`. A tap opens the choice. */
export function ChoiceRow({ name, value, onPress }: ChoiceRowProps) {
  const { t } = useTranslation();

  return (
    <Row
      ground="blue"
      label={name}
      value={value}
      accessibilityLabel={t('records.screen.choiceLabel', { name, value })}
      onPress={onPress}
    />
  );
}

type ChoiceCellsProps<T> = {
  /** What is chosen, for the screen readers. */
  label: string;
  /** `spokenLabel` is for the screen readers, when the label has a symbol. */
  options: readonly { value: T; label: string; spokenLabel?: string }[];
  selected: T;
  /** What is around the cells. */
  ground?: 'blue' | 'white';
  onSelect: (value: T) => void;
};

/** Cells in one row, for a few short options. The selected one stands out of the track. */
export function ChoiceCells<T extends string | number>({
  label,
  options,
  selected,
  ground = 'blue',
  onSelect,
}: ChoiceCellsProps<T>) {
  const { fontScale } = useWindowDimensions();
  const isOnWhite = ground === 'white';

  return (
    <View
      role="radiogroup"
      aria-label={label}
      style={[styles.cells, isOnWhite && styles.cellsOnWhite]}>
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
              // Two by two when the text is too large for one row. A white block is narrower.
              fontScale > 1.2 && (isOnWhite ? styles.cellAlone : styles.cellWide),
              pressed && (isOnWhite ? styles.pressedOnWhite : styles.pressed),
              isSelected && (isOnWhite ? styles.cellSelectedOnWhite : styles.cellSelected),
            ]}>
            <Text
              style={[
                styles.cellLabel,
                isOnWhite && styles.cellLabelOnWhite,
                isSelected &&
                  (isOnWhite ? styles.cellLabelSelectedOnWhite : styles.cellLabelSelected),
              ]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.blue,
  },
  choice: {
    flexGrow: 1,
    alignSelf: 'center',
    width: '100%',
    maxWidth: MaxFieldWidth,
    gap: Spacing.three,
    paddingHorizontal: Gutter,
    paddingTop: Spacing.two,
    paddingBottom: Gutter,
  },
  cells: {
    ...Rounded.control,
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: Spacing.one,
    backgroundColor: Colors.blueDeep,
  },
  cellsOnWhite: {
    backgroundColor: Colors.blueSoft,
  },
  cell: {
    ...Rounded.cell,
    flexGrow: 1,
    flexBasis: 0,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // As wide as their labels: the two units don't have the same length.
  cellOnWhite: {
    flexBasis: 'auto',
    paddingHorizontal: Spacing.two,
  },
  cellWide: {
    flexBasis: '40%',
  },
  cellAlone: {
    flexBasis: '100%',
  },
  pressed: {
    backgroundColor: Colors.blueDeepPressed,
  },
  pressedOnWhite: {
    backgroundColor: Colors.blueSoftPressed,
  },
  cellSelected: {
    backgroundColor: Colors.white,
  },
  cellSelectedOnWhite: {
    backgroundColor: Colors.blue,
  },
  cellLabel: {
    color: Colors.white,
    fontFamily: Lexend.semiBold,
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
  },
  cellLabelOnWhite: {
    color: Colors.blue,
  },
  cellLabelSelected: {
    color: Colors.ink,
    fontFamily: Lexend.bold,
  },
  cellLabelSelectedOnWhite: {
    color: Colors.white,
    fontFamily: Lexend.bold,
  },
});
