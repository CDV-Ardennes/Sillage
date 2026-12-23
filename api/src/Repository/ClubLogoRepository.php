<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\ClubLogo;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/** @extends ServiceEntityRepository<ClubLogo> */
final class ClubLogoRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, ClubLogo::class);
    }
}
