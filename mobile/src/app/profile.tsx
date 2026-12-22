import { useIsFocused } from 'expo-router';

import { ProfileScreen } from '@/components/profile-screen';

export default function ProfileRoute() {
  return <ProfileScreen isFocused={useIsFocused()} />;
}
