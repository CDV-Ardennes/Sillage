import { goBack, openClub } from '@/clubs/navigation';
import { ClubsScreen } from '@/components/clubs-screen';

export default function ClubsRoute() {
  return <ClubsScreen onBack={goBack} onOpenClub={openClub} />;
}
