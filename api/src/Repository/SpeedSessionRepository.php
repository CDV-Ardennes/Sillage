<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\SpeedSession;
use App\Entity\User;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;
use Symfony\Component\Uid\Uuid;

/** @extends ServiceEntityRepository<SpeedSession> */
final class SpeedSessionRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, SpeedSession::class);
    }

    public function countOf(User $user): int
    {
        return $this->count(['user' => $user]);
    }

    /**
     * The database deletes its best speeds and its times with it.
     *
     * @return bool false when the sailor has no such session
     */
    public function deleteOneOf(User $user, Uuid $id): bool
    {
        /** @var int $count */
        $count = $this
            ->createQueryBuilder('session')
            ->delete()
            ->where('session.id = :id')
            ->andWhere('session.user = :user')
            ->setParameter('id', $id, 'uuid')
            ->setParameter('user', $user)
            ->getQuery()
            ->execute();

        return $count > 0;
    }
}
