import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text } from 'react-native';

import { AccountText } from '@/components/account-text';
import { AccountView } from '@/components/account-view';
import { RankingsView } from '@/components/rankings-view';
import { Colors, Lexend } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import type { RecordsChoice } from '@/hooks/use-requested-records';

type RecordsScreenProps = {
  isFocused?: boolean;
  choice: RecordsChoice;
  onChange: (change: Partial<RecordsChoice>) => void;
};

export function RecordsScreen({ isFocused = true, ...props }: RecordsScreenProps) {
  const { t } = useTranslation();
  const { status } = useAuth();

  // The web version, or a build without API.
  if (status !== 'loggedIn') {
    return (
      <AccountView title={t('records.screen.title')} field="white" hasTabBar isFocused={isFocused}>
        <AccountText>{t('records.screen.disabled')}</AccountText>
      </AccountView>
    );
  }

  return (
    <>
      {isFocused && <StatusBar style="light" />}
      <RankingsView
        isFocused={isFocused}
        header={
          <Text style={styles.title} role="heading">
            {t('records.screen.title')}
          </Text>
        }
        {...props}
      />
    </>
  );
}

const styles = StyleSheet.create({
  title: {
    minHeight: 32,
    color: Colors.white,
    fontFamily: Lexend.semiBold,
    fontSize: 20,
    lineHeight: 28,
  },
});
