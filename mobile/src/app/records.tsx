import { useIsFocused } from 'expo-router';

import { RecordsScreen } from '@/components/records-screen';
import { useRequestedRecords } from '@/hooks/use-requested-records';

export default function RecordsRoute() {
  const [choice, change] = useRequestedRecords();

  return <RecordsScreen isFocused={useIsFocused()} choice={choice} onChange={change} />;
}
