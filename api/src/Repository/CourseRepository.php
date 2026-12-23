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
     * The courses whose first and last lines are crossed by the track of the session. App\Course\CourseTimeCalculator checks
     * the other lines.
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
                    JOIN course ON ST_Intersects(ST_GeometryN(course.lines::geometry, 1), session.track::geometry)
                        AND ST_Intersects(
                            ST_GeometryN(course.lines::geometry, ST_NumGeometries(course.lines::geometry)),
                            session.track::geometry
                        )
                    WHERE session.id = :session
                    SQL,
                ['session' => $sessionId->toRfc4122()],
            );

        return [] === $ids ? [] : $this->findBy(['id' => $ids]);
    }

    /**
     * Whether two of these lines cross or touch each other.
     *
     * @param array{type: 'MultiLineString', coordinates: list<list<array{float, float}>>} $lines
     */
    public function areCrossing(array $lines): bool
    {
        return true === $this
            ->getEntityManager()
            ->getConnection()
            ->fetchOne(
                <<<'SQL'
                    WITH line AS (SELECT path[1] AS position, geom FROM ST_Dump(ST_GeomFromGeoJSON(:lines)))
                    SELECT EXISTS (
                        SELECT 1
                        FROM line
                        JOIN line other ON other.position > line.position AND ST_Intersects(other.geom, line.geom)
                    )
                    SQL,
                ['lines' => json_encode($lines, \JSON_THROW_ON_ERROR | \JSON_PRESERVE_ZERO_FRACTION)],
            );
    }
}
