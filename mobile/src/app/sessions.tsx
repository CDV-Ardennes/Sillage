import { useIsFocused } from 'expo-router';

import { SessionsScreen } from '@/components/sessions-screen';

export default function SessionsRoute() {
  return <SessionsScreen isFocused={useIsFocused()} />;
}
