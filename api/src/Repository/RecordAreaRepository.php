<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\RecordArea;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/** @extends ServiceEntityRepository<RecordArea> */
final class RecordAreaRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, RecordArea::class);
    }

    /**
     * Whether PostGIS accepts the outline: its sides don't cross or touch, and it has a surface.
     *
     * @param array{type: 'Polygon', coordinates: list<list<array{float, float}>>} $polygon
     */
    public function isValidOutline(array $polygon): bool
    {
        return true === $this
            ->getEntityManager()
            ->getConnection()
            ->fetchOne('SELECT ST_IsValid(ST_GeomFromGeoJSON(:polygon))', [
                'polygon' => json_encode($polygon, \JSON_THROW_ON_ERROR | \JSON_PRESERVE_ZERO_FRACTION),
            ]);
    }
}
