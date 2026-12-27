<?php

declare(strict_types=1);

namespace App\Repository;

use App\ApiResource\GarminActivityListItem;
use App\Entity\GarminActivity;
use App\Entity\User;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\Persistence\ManagerRegistry;
use Symfony\Component\Uid\Uuid;

/** @extends ServiceEntityRepository<GarminActivity> */
final class GarminActivityRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, GarminActivity::class);
    }

    /** @return bool false when the activity is already there, or when the sailor has already imported it: nothing changes */
    public function add(GarminActivity $activity): bool
    {
        $count = $this
            ->getEntityManager()
            ->getConnection()
            ->executeStatement(<<<'SQL'
                INSERT INTO garmin_activity
                    (id, user_id, sport, device, distance, started_at, ended_at, fixes, ignored)
                SELECT :id, :user, :sport, :device, :distance, :startedAt, :endedAt, :fixes, :ignored
                WHERE NOT EXISTS (SELECT 1 FROM speed_session WHERE id = :id)
                ON CONFLICT (id) DO NOTHING
                SQL, [
                'id' => $activity->id,
                'user' => $activity->user->id,
                'sport' => $activity->sport->value,
                'device' => $activity->device,
                'distance' => $activity->distance,
                'startedAt' => $activity->startedAt,
                'endedAt' => $activity->endedAt,
                'fixes' => $activity->fixes,
                'ignored' => $activity->ignored,
            ], [
                'id' => 'uuid',
                'user' => 'uuid',
                'distance' => Types::FLOAT,
                'startedAt' => Types::DATETIMETZ_IMMUTABLE,
                'endedAt' => Types::DATETIMETZ_IMMUTABLE,
                'fixes' => Types::JSONB,
                'ignored' => Types::BOOLEAN,
            ]);

        return $count > 0;
    }

    /** The app doesn't offer such an activity. A session that starts at the end of another one isn't during it. */
    public function isDuringSession(Uuid $id): bool
    {
        return true === $this->getEntityManager()->getConnection()->fetchOne(<<<'SQL'
            SELECT EXISTS (
                SELECT 1 FROM garmin_activity activity
                JOIN speed_session session ON session.user_id = activity.user_id
                    AND session.started_at < activity.ended_at AND session.ended_at > activity.started_at
                WHERE activity.id = :id
            )
            SQL, ['id' => $id], ['id' => 'uuid']);
    }

    /**
     * The activities of a sailor, the newest first. The points stay in the database.
     *
     * @return list<GarminActivityListItem>
     */
    public function findItemsOf(User $user): array
    {
        /** @var list<GarminActivityListItem> */
        return $this
            ->createQueryBuilder('activity')
            ->select(\sprintf(
                'NEW %s(activity.id, activity.sport, activity.device, activity.distance, activity.startedAt, '
                . 'activity.endedAt, activity.ignored)',
                GarminActivityListItem::class,
            ))
            ->where('activity.user = :user')
            ->orderBy('activity.startedAt', 'DESC')
            ->addOrderBy('activity.id', 'DESC')
            ->setParameter('user', $user)
            ->getQuery()
            ->getResult();
    }

    public function findOneOf(User $user, Uuid $id): ?GarminActivity
    {
        return $this->findOneBy(['id' => $id, 'user' => $user]);
    }

    /** @return bool false when the sailor has no such activity */
    public function ignore(User $user, Uuid $id): bool
    {
        /** @var int $count */
        $count = $this
            ->createQueryBuilder('activity')
            ->update()
            ->set('activity.ignored', ':ignored')
            ->where('activity.id = :id')
            ->andWhere('activity.user = :user')
            ->setParameter('ignored', true, Types::BOOLEAN)
            ->setParameter('id', $id, 'uuid')
            ->setParameter('user', $user)
            ->getQuery()
            ->execute();

        return $count > 0;
    }

    public function deleteOf(User $user): void
    {
        $this
            ->createQueryBuilder('activity')
            ->delete()
            ->where('activity.user = :user')
            ->setParameter('user', $user)
            ->getQuery()
            ->execute();
    }

    /** The sailor has imported it: the session has the same id. */
    public function deleteImported(Uuid $sessionId): void
    {
        $this
            ->createQueryBuilder('activity')
            ->delete()
            ->where('activity.id = :id')
            ->setParameter('id', $sessionId, 'uuid')
            ->getQuery()
            ->execute();
    }

    /** @return int the number of deleted activities */
    public function deleteStartedBefore(\DateTimeImmutable $time): int
    {
        /** @var int */
        return $this
            ->createQueryBuilder('activity')
            ->delete()
            ->where('activity.startedAt < :time')
            ->setParameter('time', $time)
            ->getQuery()
            ->execute();
    }
}
