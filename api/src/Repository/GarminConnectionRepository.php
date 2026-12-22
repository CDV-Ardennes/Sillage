<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\GarminConnection;
use App\Entity\User;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/** @extends ServiceEntityRepository<GarminConnection> */
final class GarminConnectionRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, GarminConnection::class);
    }

    public function findOneByUser(User $user): ?GarminConnection
    {
        return $this->findOneBy(['user' => $user]);
    }

    public function findOneByGarminUserId(string $garminUserId): ?GarminConnection
    {
        return $this->findOneBy(['garminUserId' => $garminUserId]);
    }

    /** @return list<GarminConnection> those whose refresh token ends before the given time */
    public function findExpiringBefore(\DateTimeImmutable $time): array
    {
        /** @var list<GarminConnection> */
        return $this
            ->createQueryBuilder('connection')
            ->where('connection.refreshTokenExpiresAt < :time')
            ->orderBy('connection.refreshTokenExpiresAt')
            ->setParameter('time', $time)
            ->getQuery()
            ->getResult();
    }
}
