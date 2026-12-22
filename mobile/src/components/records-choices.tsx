import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TextButton } from '@/components/text-button';
import { Colors, Lexend, MaxFieldWidth, Spacing } from '@/constants/theme';

type ChoiceViewProps = { title: string; onCancel: () => void; children: ReactNode };

/** A choice takes the whole screen, and a tap on a cell closes it. */
export function ChoiceView({ title, onCancel, children }: ChoiceViewProps) {
  const { t } = useTranslation();

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <ScrollView alwaysBounceVertical={false} contentContainerStyle={styles.choice}>
        <View style={styles.choiceHeader}>
          <Text style={styles.title} role="heading">
            {title}
          </Text>
          <TextButton label={t('records.screen.cancel')} onPress={onCancel} />
        </View>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

type ChoiceRowProps = { name: string; value: string; onPress: () => void };

/** The name of a choice and its value. A tap opens the choice. */
export function ChoiceRow({ name, value, onPress }: ChoiceRowProps) {
  const { t } = useTranslation();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('records.screen.choiceLabel', { name, value })}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <Text style={styles.rowName}>{name}</Text>
      <Text style={styles.rowValue}>{value}</Text>
      <Image
        source={require('@/assets/images/chevron.svg')}
        tintColor={Colors.ink}
        style={styles.chevron}
        accessible={false}
      />
    </Pressable>
  );
}

type ChoiceCellsProps<T> = {
  /** What is chosen, for the screen readers. */
  label: string;
  options: readonly { value: T; label: string }[];
  selected: T;
  onSelect: (value: T) => void;
};

/** Cells in one row, for a few short options. */
export function ChoiceCells<T extends string | number>({
  label,
  options,
  selected,
  onSelect,
}: ChoiceCellsProps<T>) {
  const { fontScale } = useWindowDimensions();

  return (
    <View role="radiogroup" aria-label={label} style={styles.cells}>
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
              // Two by two when the text is too large for one row.
              fontScale > 1.2 && styles.cellWide,
              pressed && styles.pressed,
              isSelected && styles.cellSelected,
            ]}>
            <Text style={[styles.cellLabel, isSelected && styles.onInk]}>{option.label}</Text>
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
  title: {
    minHeight: 32,
    color: Colors.white,
    fontFamily: Lexend.semiBold,
    fontSize: 20,
    lineHeight: 28,
  },
  choice: {
    flexGrow: 1,
    alignSelf: 'center',
    width: '100%',
    maxWidth: MaxFieldWidth,
    gap: Spacing.four,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.four,
  },
  choiceHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: Spacing.three,
  },
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    backgroundColor: Colors.white,
  },
  pressed: {
    backgroundColor: Colors.whitePressed,
  },
  rowName: {
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 18,
    lineHeight: 26,
  },
  rowValue: {
    flex: 1,
    color: Colors.ink,
    fontFamily: Lexend.bold,
    fontSize: 20,
    lineHeight: 28,
    textAlign: 'right',
  },
  chevron: {
    width: 24,
    height: 24,
  },
  cells: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  cell: {
    flexGrow: 1,
    flexBasis: 0,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: Colors.white,
    backgroundColor: Colors.white,
  },
  cellWide: {
    flexBasis: '40%',
  },
  cellSelected: {
    backgroundColor: Colors.ink,
  },
  cellLabel: {
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
  },
  onInk: {
    color: Colors.white,
  },
});
