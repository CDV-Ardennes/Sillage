import { useIsFocused } from 'expo-router';

import { RecordsScreen } from '@/components/records-screen';
import { useRequestedArea } from '@/hooks/use-requested-area';

export default function RecordsRoute() {
  const [areaId, setAreaId] = useRequestedArea();

  return <RecordsScreen isFocused={useIsFocused()} areaId={areaId} onSelectArea={setAreaId} />;
}
