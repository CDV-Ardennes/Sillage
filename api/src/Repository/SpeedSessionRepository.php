<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\SpeedSession;
use App\Entity\User;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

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
}
