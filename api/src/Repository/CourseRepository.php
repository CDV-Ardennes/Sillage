<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\Course;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;
use Symfony\Component\Uid\Uuid;

/**
 * The lines are compared as `geometry`, as the record areas in SpeedSessionAreaBestRepository.
 *
 * @extends ServiceEntityRepository<Course>
 */
final class CourseRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Course::class);
    }

    /**
     * The courses whose two lines are crossed by the track of the session.
     *
     * @return list<Course>
     */
    public function findCrossedBy(Uuid $sessionId): array
    {
        $ids = $this
            ->getEntityManager()
            ->getConnection()
            ->fetchFirstColumn(
                <<<'SQL'
                    SELECT course.id
                    FROM speed_session session
                    JOIN course ON ST_Intersects(course.start_line::geometry, session.track::geometry)
                        AND ST_Intersects(course.finish_line::geometry, session.track::geometry)
                    WHERE session.id = :session
                    SQL,
                ['session' => $sessionId->toRfc4122()],
            );

        return [] === $ids ? [] : $this->findBy(['id' => $ids]);
    }

    /**
     * Whether the two lines cross or touch each other.
     *
     * @param array{type: 'LineString', coordinates: list<array{float, float}>} $first
     * @param array{type: 'LineString', coordinates: list<array{float, float}>} $second
     */
    public function areCrossing(array $first, array $second): bool
    {
        return true === $this
            ->getEntityManager()
            ->getConnection()
            ->fetchOne('SELECT ST_Intersects(ST_GeomFromGeoJSON(:first), ST_GeomFromGeoJSON(:second))', [
                'first' => json_encode($first, \JSON_THROW_ON_ERROR | \JSON_PRESERVE_ZERO_FRACTION),
                'second' => json_encode($second, \JSON_THROW_ON_ERROR | \JSON_PRESERVE_ZERO_FRACTION),
            ]);
    }
}
