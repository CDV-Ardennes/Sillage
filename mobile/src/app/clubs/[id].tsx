import { useLocalSearchParams } from 'expo-router';

import { goBack } from '@/clubs/navigation';
import { ClubScreen } from '@/components/club-screen';

export default function ClubRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return <ClubScreen id={id} onBack={goBack} />;
}
