import { router, useIsFocused } from 'expo-router';

import { MapScreen } from '@/components/map-screen';

export default function MapRoute() {
  return (
    <MapScreen
      isFocused={useIsFocused()}
      onShowRecords={(area) => router.navigate({ pathname: '/records', params: { area } })}
    />
  );
}
