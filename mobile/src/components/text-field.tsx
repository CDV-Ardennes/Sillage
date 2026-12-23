import { useState } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { Colors, Lexend, Spacing } from '@/constants/theme';

type TextFieldProps = Pick<
  TextInputProps,
  'value' | 'editable' | 'onChangeText' | 'onSubmitEditing' | 'returnKeyType' | 'accessibilityHint'
> & { label: string };

/** A text to type in a white field, with its label above. */
export function TextField({ label, ...props }: TextFieldProps) {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View style={styles.group}>
      <Text style={styles.label} accessibilityElementsHidden importantForAccessibility="no">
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
        style={[styles.input, isFocused && styles.inputFocused]}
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
    fontSize: 18,
    lineHeight: 26,
  },
  input: {
    minHeight: 56,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderWidth: 4,
    borderColor: Colors.ink,
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 24,
  },
  inputFocused: {
    borderColor: Colors.blue,
  },
});
