import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { AccountError } from '@/components/account-text';
import { Colors, Lexend, Spacing } from '@/constants/theme';

type NicknameFieldProps = {
  value: string;
  error: string | null;
  editable: boolean;
  onChange: (value: string) => void;
  onSubmit: () => void;
};

/** The API checks the rules, and its messages are shown as they are. */
export function NicknameField({ value, error, editable, onChange, onSubmit }: NicknameFieldProps) {
  const { t } = useTranslation();
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View style={styles.group}>
      <Text style={styles.label} accessibilityElementsHidden importantForAccessibility="no">
        {t('profile.nickname.label')}
      </Text>
      <TextInput
        accessibilityLabel={t('profile.nickname.label')}
        accessibilityHint={t('profile.nickname.rules')}
        value={value}
        editable={editable}
        onChangeText={onChange}
        onSubmitEditing={onSubmit}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        autoCapitalize="none"
        autoComplete="off"
        autoCorrect={false}
        returnKeyType="done"
        selectionColor={Colors.blue}
        style={[styles.input, isFocused && styles.inputFocused]}
      />
      <Text style={styles.rules}>{t('profile.nickname.rules')}</Text>
      {error !== null && <AccountError>{error}</AccountError>}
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
  rules: {
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 14,
    lineHeight: 20,
  },
});
