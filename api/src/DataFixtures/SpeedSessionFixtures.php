<?php

declare(strict_types=1);

namespace App\DataFixtures;

use App\Course\CourseTimeWriter;
use App\Entity\BoatType;
use App\Entity\Club;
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
 * Coupée: nobody can log in as them.
 */
final class SpeedSessionFixtures extends Fixture implements DependentFixtureInterface
{
    /** Longitude and latitude of the start of a session, and its heading in degrees. The Meuse isn't in an area. */
    private const array VIEILLES_FORGES = [4.6, 49.8685, 90.0];
    private const array BAIRON = [4.7655, 49.5355, 90.0];
    private const array MEUSE = [4.72, 49.77, 90.0];

    /** From 100 m before a line of the course of CourseFixtures to the other line. */
    private const array COURSE = [4.589_69, 49.872_39, 107.2];
    private const array COURSE_BACK = [4.619_11, 49.866_53, 287.2];

    /** Enough to cross the two lines. */
    private const int COURSE_METERS = 2_250;

    private const float METERS_PER_DEGREE = 111_320;

    /** More than the 100 lines of a ranking. */
    private const int CROWD = 105;

    public function __construct(
        private readonly BestSpeedCalculator $calculator,
        private readonly AreaBestWriter $areaBests,
        private readonly CourseTimeWriter $courseTimes,
    ) {}

    #[\Override]
    public function getDependencies(): array
    {
        return [RecordAreaFixtures::class, CourseFixtures::class, ClubFixtures::class];
    }

    #[\Override]
    public function load(ObjectManager $manager): void
    {
        $camille = $this->sailor($manager, 'Camille', ClubFixtures::MAZURES);
        $dominique = $this->sailor($manager, 'Dominique', ClubFixtures::BAIRON);
        $alix = $this->sailor($manager, 'Alix');

        $sessions = [
            // The fastest run of Camille is outside the areas: their rank isn't the same in an area and everywhere.
            $this->session($camille, BoatType::Windfoil, self::VIEILLES_FORGES, 9.0, 3),
            $this->session($camille, BoatType::Windfoil, self::MEUSE, 12.5, 12),
            $this->session($dominique, BoatType::Windfoil, self::VIEILLES_FORGES, 10.5, 5),
            $this->session($dominique, BoatType::DinghySingle, self::BAIRON, 5.5, 20),
            $this->session($alix, BoatType::DinghySingle, self::BAIRON, 5.0, 21),
            $this->session($alix, BoatType::Other, self::VIEILLES_FORGES, 4.0, 22),
            $this->session($camille, BoatType::DinghySingle, self::COURSE, 4.5, 6),
            $this->session($dominique, BoatType::DinghySingle, self::COURSE_BACK, 4.8, 7),
            $this->session($alix, BoatType::DinghySingle, self::COURSE, 4.2, 8),
            $this->session($dominique, BoatType::Windfoil, self::COURSE, 9.5, 9),
        ];
        $takenOut = $this->session($alix, BoatType::DinghySingle, self::BAIRON, 14.0, 23);
        $takenOut->ranked = false;
        $sessions[] = $takenOut;

        for ($number = 1; $number <= self::CROWD; ++$number) {
            $sessions[] = $this->session(
                // One in three has a club.
                $this->sailor(
                    $manager,
                    \sprintf('Voileux %d', $number),
                    0 === ($number % 3) ? ClubFixtures::MAZURES : null,
                ),
                BoatType::Windfoil,
                self::VIEILLES_FORGES,
                3.0 + ($number / 20),
                1 + ($number % 28),
            );
        }

        foreach ($sessions as $session) {
            $manager->persist($session);
        }

        // The areas and the courses are compared with the tracks in the database.
        $manager->flush();
        foreach ($sessions as $session) {
            $this->areaBests->write($session);
            $this->courseTimes->write($session);
        }
    }

    private function sailor(ObjectManager $manager, string $nickname, ?string $club = null): User
    {
        $user = new User('fixture-' . User::canonicalize($nickname), $nickname);
        if (null !== $club) {
            $user->join($this->getReference($club, Club::class));
        }

        $manager->persist($user);

        return $user;
    }

    /**
     * A straight line, with a speed that goes up and down around the given one, in m/s. It lasts four minutes, or the
     * time to sail the course.
     *
     * @param array{float, float, float} $start
     */
    private function session(User $user, BoatType $boatType, array $start, float $speed, int $day): SpeedSession
    {
        $startedAt = new \DateTimeImmutable(\sprintf('2026-11-%02d 14:00:00 Europe/Paris', $day));
        [$longitude, $latitude, $heading] = $start;
        $isOnCourse = \in_array($start, [self::COURSE, self::COURSE_BACK], strict: true);
        $duration = $isOnCourse ? (int) ceil(self::COURSE_METERS / $speed) : 240;
        $east = sin(deg2rad($heading)) / (self::METERS_PER_DEGREE * cos(deg2rad($latitude)));
        $north = cos(deg2rad($heading)) / self::METERS_PER_DEGREE;
        $meters = 0.0;
        $fixes = [];
        for ($second = 0; $second < $duration; ++$second) {
            $current = $speed + sin($second / 15);
            $meters += $current;
            $fixes[] = [
                'time' => ($startedAt->getTimestamp() + $second) * 1000,
                'latitude' => $latitude + ($meters * $north),
                'longitude' => $longitude + ($meters * $east),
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
            $startedAt->modify(\sprintf('+%d seconds', $duration)),
            $bests->best100m,
            $bests->best500m,
            $bests->best1000m,
            $bests->best1nm,
            $fixes,
        );
    }
}
