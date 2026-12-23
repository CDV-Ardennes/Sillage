import { router, useIsFocused } from 'expo-router';

import { openClub } from '@/clubs/navigation';
import { MapScreen } from '@/components/map-screen';

export default function MapRoute() {
  return (
    <MapScreen
      isFocused={useIsFocused()}
      onShowRecords={(params) => router.navigate({ pathname: '/records', params })}
      onShowClub={openClub}
    />
  );
}
