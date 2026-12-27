import { useState } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { Colors, Lexend, Rounded, Spacing } from '@/constants/theme';

type TextFieldProps = Pick<
  TextInputProps,
  'value' | 'editable' | 'onChangeText' | 'onSubmitEditing' | 'returnKeyType' | 'accessibilityHint'
> & {
  label: string;
  /** What is around the field. */
  ground?: 'white' | 'blue';
};

/** A text to type, with its label above. */
export function TextField({ label, ground = 'white', ...props }: TextFieldProps) {
  const [isFocused, setIsFocused] = useState(false);
  const isOnBlue = ground === 'blue';

  return (
    <View style={styles.group}>
      <Text
        style={[styles.label, isOnBlue && styles.labelOnBlue]}
        accessibilityElementsHidden
        importantForAccessibility="no">
        {label}
      </Text>
      <TextInput
        {...props}
        accessibilityLabel={label}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        autoCapitalize="none"
        autoComplete="off"
        autoCorrect={false}
        selectionColor={Colors.blue}
        style={[
          styles.input,
          isOnBlue && styles.inputOnBlue,
          isFocused && (isOnBlue ? styles.inputFocusedOnBlue : styles.inputFocused),
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: Spacing.two,
  },
  label: {
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 16,
    lineHeight: 24,
  },
  labelOnBlue: {
    color: Colors.white,
  },
  input: {
    ...Rounded.control,
    minHeight: 60,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderWidth: 2,
    borderColor: Colors.slate,
    backgroundColor: Colors.white,
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 22,
  },
  inputOnBlue: {
    borderColor: Colors.white,
  },
  inputFocused: {
    borderColor: Colors.blue,
  },
  inputFocusedOnBlue: {
    borderColor: Colors.ink,
  },
});
