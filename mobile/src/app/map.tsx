import { useIsFocused } from 'expo-router';

import { MapScreen } from '@/components/map-screen';

export default function MapRoute() {
  return <MapScreen isFocused={useIsFocused()} />;
}
