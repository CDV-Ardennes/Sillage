import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';

import { AccountText } from '@/components/account-text';
import { AccountView } from '@/components/account-view';
import { RankingsView } from '@/components/rankings-view';
import { ScreenHeader } from '@/components/screen-header';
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
        <AccountText isStrong>{t('records.screen.disabled')}</AccountText>
      </AccountView>
    );
  }

  return (
    <>
      {isFocused && <StatusBar style="light" />}
      <RankingsView
        isFocused={isFocused}
        header={<ScreenHeader size="large">{t('records.screen.title')}</ScreenHeader>}
        {...props}
      />
    </>
  );
}
