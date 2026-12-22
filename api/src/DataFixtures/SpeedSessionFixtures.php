<?php

declare(strict_types=1);

namespace App\DataFixtures;

use App\Entity\BoatType;
use App\Entity\SpeedSession;
use App\Entity\User;
use App\Speed\AreaBestWriter;
use App\Speed\BestSpeedCalculator;
use Doctrine\Bundle\FixturesBundle\Fixture;
use Doctrine\Common\DataFixtures\DependentFixtureInterface;
use Doctrine\Persistence\ObjectManager;
use Symfony\Component\Uid\UuidV7;

/**
 * Made-up sailors and sessions, so that the rankings of a dev database aren't empty. Their subject isn't one of
 * Coupée: only App\Controller\Admin\DevLoginController logs them in, in the dev environment. Camille opens the admin.
 */
final class SpeedSessionFixtures extends Fixture implements DependentFixtureInterface
{
    /** Longitude and latitude of the start of a session. The Meuse isn't in an area. */
    private const array VIEILLES_FORGES = [4.6, 49.8685];
    private const array BAIRON = [4.7655, 49.5355];
    private const array MEUSE = [4.72, 49.77];

    private const float METERS_PER_DEGREE = 111_320;

    /** More than the 100 lines of a ranking. */
    private const int CROWD = 105;

    public function __construct(
        private readonly BestSpeedCalculator $calculator,
        private readonly AreaBestWriter $areaBests,
    ) {}

    #[\Override]
    public function getDependencies(): array
    {
        return [RecordAreaFixtures::class];
    }

    #[\Override]
    public function load(ObjectManager $manager): void
    {
        $camille = $this->sailor($manager, 'Camille');
        $camille->grantAdmin();
        $dominique = $this->sailor($manager, 'Dominique');
        $alix = $this->sailor($manager, 'Alix');

        $sessions = [
            // The fastest run of Camille is outside the areas: their rank isn't the same in an area and everywhere.
            $this->session($camille, BoatType::Windfoil, self::VIEILLES_FORGES, 9.0, 3),
            $this->session($camille, BoatType::Windfoil, self::MEUSE, 12.5, 12),
            $this->session($dominique, BoatType::Windfoil, self::VIEILLES_FORGES, 10.5, 5),
            $this->session($dominique, BoatType::DinghySingle, self::BAIRON, 5.5, 20),
            $this->session($alix, BoatType::DinghySingle, self::BAIRON, 5.0, 21),
            $this->session($alix, BoatType::Other, self::VIEILLES_FORGES, 4.0, 22),
        ];
        $takenOut = $this->session($alix, BoatType::DinghySingle, self::BAIRON, 14.0, 23);
        $takenOut->ranked = false;
        $sessions[] = $takenOut;

        for ($number = 1; $number <= self::CROWD; ++$number) {
            $sessions[] = $this->session(
                $this->sailor($manager, \sprintf('Marin %d', $number)),
                BoatType::Windfoil,
                self::VIEILLES_FORGES,
                3.0 + ($number / 20),
                1 + ($number % 28),
            );
        }

        foreach ($sessions as $session) {
            $manager->persist($session);
        }

        // The areas are compared with the tracks in the database.
        $manager->flush();
        foreach ($sessions as $session) {
            $this->areaBests->write($session);
        }
    }

    private function sailor(ObjectManager $manager, string $nickname): User
    {
        $user = new User('fixture-' . User::canonicalize($nickname), $nickname);
        $manager->persist($user);

        return $user;
    }

    /**
     * Four minutes to the east, with a speed that goes up and down around the given one, in m/s.
     *
     * @param array{float, float} $start
     */
    private function session(User $user, BoatType $boatType, array $start, float $speed, int $day): SpeedSession
    {
        $startedAt = new \DateTimeImmutable(\sprintf('2026-11-%02d 14:00:00 Europe/Paris', $day));
        $metersPerDegree = self::METERS_PER_DEGREE * cos(deg2rad($start[1]));
        $meters = 0.0;
        $fixes = [];
        for ($second = 0; $second < 240; ++$second) {
            $current = $speed + sin($second / 15);
            $meters += $current;
            $fixes[] = [
                'time' => ($startedAt->getTimestamp() + $second) * 1000,
                'latitude' => $start[1],
                'longitude' => $start[0] + ($meters / $metersPerDegree),
                'speed' => $current,
                'accuracy' => 4.0,
            ];
        }

        $bests = $this->calculator->calculate($fixes);

        return new SpeedSession(
            new UuidV7(),
            $user,
            $boatType,
            $startedAt,
            $startedAt->modify('+240 seconds'),
            $bests->best100m,
            $bests->best500m,
            $bests->best1000m,
            $bests->best1nm,
            $fixes,
        );
    }
}
