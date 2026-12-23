import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { AccountError } from '@/components/account-text';
import { TextField } from '@/components/text-field';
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

  return (
    <View style={styles.group}>
      <TextField
        label={t('profile.nickname.label')}
        accessibilityHint={t('profile.nickname.rules')}
        value={value}
        editable={editable}
        onChangeText={onChange}
        onSubmitEditing={onSubmit}
        returnKeyType="done"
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
  rules: {
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 14,
    lineHeight: 20,
  },
});
