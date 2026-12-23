<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\Club;
use App\Entity\User;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/** @extends ServiceEntityRepository<User> */
final class UserRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, User::class);
    }

    public function findOneByCoupeeSubject(string $subject): ?User
    {
        return $this->findOneBy(['coupeeSubject' => $subject]);
    }

    public function findOneByNickname(string $nickname): ?User
    {
        return $this->findOneBy(['nicknameCanonical' => User::canonicalize($nickname)]);
    }

    public function countMembersOf(Club $club): int
    {
        return $this->count(['club' => $club]);
    }
}
