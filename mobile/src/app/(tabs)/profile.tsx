import { router, useIsFocused } from 'expo-router';

import { openClub } from '@/clubs/navigation';
import { ProfileScreen } from '@/components/profile-screen';

export default function ProfileRoute() {
  return (
    <ProfileScreen
      isFocused={useIsFocused()}
      onOpenClub={openClub}
      onChooseClub={() => router.push('/clubs')}
    />
  );
}
