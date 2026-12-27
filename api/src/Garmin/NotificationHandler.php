<?php

declare(strict_types=1);

namespace App\Garmin;

use App\Entity\GarminActivity;
use App\Entity\User;
use App\Repository\GarminActivityRepository;
use App\Repository\GarminConnectionRepository;
use App\Validator\Fixes;
use Doctrine\ORM\EntityManagerInterface;
use Psr\Log\LoggerInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\Uid\Uuid;

use function Symfony\Component\Clock\now;

/**
 * Saves what a notification of Garmin tells. Garmin sends a notification again when it gets no answer: handling it
 * twice changes nothing.
 */
final readonly class NotificationHandler
{
    /** An activity that isn't imported is deleted this long after its start, and an older one isn't saved. */
    public const string ACTIVITY_LIFETIME = '90 days';

    /**
     * Never change it: the sessions already imported would be offered again, under another id.
     */
    private const string NAMESPACE = '1eacaaf5-273f-4bc2-94f4-fad067dcb0c4';

    public function __construct(
        private GarminConnectionRepository $connections,
        private GarminActivityRepository $activities,
        private Disconnector $disconnector,
        private EntityManagerInterface $entityManager,
        #[Autowire(service: 'garmin.logger')]
        private LoggerInterface $logger,
    ) {}

    /** @return array<string, positive-int> the number of activities to import that are new, by the id of the sailor */
    public function handle(Notification $notification): array
    {
        $counts = [];
        foreach ($notification->activities as $activity) {
            $connection = $this->connections->findOneByGarminUserId($activity->garminUserId);
            if (null === $connection) {
                $this->logger->warning('An activity of Garmin is from a sailor who is not connected');
                continue;
            }

            if ($this->add($connection->user, $activity)) {
                $userId = $connection->user->id->toRfc4122();
                $counts[$userId] = ($counts[$userId] ?? 0) + 1;
            }
        }

        foreach ($notification->sharing as $garminUserId => $isShared) {
            $connection = $this->connections->findOneByGarminUserId((string) $garminUserId);
            if (null !== $connection) {
                $connection->activitiesShared = $isShared;
            }
        }

        $this->entityManager->flush();

        foreach ($notification->disconnections as $garminUserId) {
            $connection = $this->connections->findOneByGarminUserId($garminUserId);
            if (null !== $connection) {
                $this->disconnector->confirm($connection);
            }
        }

        return $counts;
    }

    /** The sailor is part of the id: the API refuses the session of another sailor (ADR 0020). */
    public static function sessionId(User $user, string $activityId): Uuid
    {
        return Uuid::v5(Uuid::fromString(self::NAMESPACE), \sprintf('%s/%s', $user->id->toRfc4122(), $activityId));
    }

    /** @return bool true when the sailor has a new activity to import */
    private function add(User $user, ReceivedActivity $activity): bool
    {
        $startedAt = self::toDate($activity->fixes[0]['time']);
        $points = ['points' => \count($activity->fixes)];
        if ($startedAt < now()->modify('-' . self::ACTIVITY_LIFETIME)) {
            $this->logger->info('An activity of Garmin is too old');

            return false;
        }

        // The API would refuse the session.
        if ($points['points'] > Fixes::MAX_COUNT) {
            $this->logger->warning('An activity of Garmin has too many points: {points}', $points);

            return false;
        }

        $id = self::sessionId($user, $activity->activityId);
        $isNew = $this->activities->add(
            new GarminActivity(
                $id,
                $user,
                $activity->sport,
                $activity->device,
                $activity->distance,
                $startedAt,
                self::toDate($activity->fixes[\count($activity->fixes) - 1]['time']),
                $activity->fixes,
            ),
        );
        $this->logger->info(
            $isNew
                ? 'An activity of Garmin was saved, with {points} points'
                : 'An activity of Garmin was already received, with {points} points',
            $points,
        );

        // The app hides an activity during a session of the sailor.
        return $isNew && !$this->activities->isDuringSession($id);
    }

    private static function toDate(int $milliseconds): \DateTimeImmutable
    {
        return \DateTimeImmutable::createFromTimestamp(intdiv($milliseconds, num2: 1000));
    }
}
