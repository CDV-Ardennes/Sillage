import { useIsFocused } from 'expo-router';

import { SpeedScreen } from '@/components/speed-screen';

export default function SpeedRoute() {
  return <SpeedScreen isFocused={useIsFocused()} />;
}
