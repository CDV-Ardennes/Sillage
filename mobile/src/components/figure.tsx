import { StyleSheet, Text, View } from 'react-native';

import { Lexend } from '@/constants/theme';

/** Widths in em. Lexend has no tabular figures: each digit gets the same cell, so that a changing value doesn't move. */
const DIGIT_WIDTH = 0.64;
const SEPARATOR_WIDTH = 0.28;
const EM_DASH_WIDTH = 1;
const LINE_HEIGHT = 1.25;

function cellWidth(character: string): number {
  if (character === '—') {
    return EM_DASH_WIDTH;
  }

  return character === ',' || character === ':' ? SEPARATOR_WIDTH : DIGIT_WIDTH;
}

/** Width of `text` at a given font size. */
export function figureWidth(text: string, size: number): number {
  return size * [...text].reduce((sum, character) => sum + cellWidth(character), 0);
}

/** Largest font size at which `text` fits in `width`. */
export function figureSizeToFit(text: string, width: number): number {
  return Math.floor(width / figureWidth(text, 1));
}

type FigureProps = {
  /** Digits, `,`, `:`, `–` and `—` only. */
  text: string;
  size: number;
  color: string;
  accessibilityLabel: string;
};

/** A value made of digits, set in fixed cells. The size is the caller's: it doesn't follow the system text size. */
export function Figure({ text, size, color, accessibilityLabel }: FigureProps) {
  return (
    <View accessible accessibilityLabel={accessibilityLabel} style={styles.figure}>
      {[...text].map((character, index) => (
        <Text
          key={index}
          allowFontScaling={false}
          style={[
            styles.character,
            {
              color,
              fontSize: size,
              lineHeight: size * LINE_HEIGHT,
              // The glyph may be wider than its cell: only the empty sides overlap.
              width: size,
              marginHorizontal: (size * (cellWidth(character) - 1)) / 2,
            },
          ]}>
          {character}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  figure: {
    flexDirection: 'row',
  },
  character: {
    fontFamily: Lexend.bold,
    textAlign: 'center',
  },
});
