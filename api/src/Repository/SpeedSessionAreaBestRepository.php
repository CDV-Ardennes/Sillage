<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\SpeedSessionAreaBest;
use App\Speed\BestSpeeds;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;
use Symfony\Component\Uid\Uuid;

/**
 * The positions are compared as `geometry`: over the size of a lake, the straight lines of the map and the ones of the
 * globe differ by less than the error of a GPS.
 *
 * @extends ServiceEntityRepository<SpeedSessionAreaBest>
 */
final class SpeedSessionAreaBestRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, SpeedSessionAreaBest::class);
    }

    /**
     * For each area that the track of the session crosses, the indexes of the points inside it.
     *
     * @return array<string, array<int, true>> by identifier of area
     */
    public function findPointsInside(Uuid $sessionId): array
    {
        /** @var array<string, string|null> $rows */
        $rows = $this
            ->getEntityManager()
            ->getConnection()
            ->fetchAllKeyValue(
                <<<'SQL'
                    SELECT area.id, json_agg(point.path[1] - 1) FILTER (WHERE ST_Covers(area.polygon::geometry, point.geom))
                    FROM speed_session session
                    JOIN record_area area ON ST_Intersects(area.polygon::geometry, session.track::geometry)
                    CROSS JOIN LATERAL ST_DumpPoints(session.track::geometry) point
                    WHERE session.id = :session
                    GROUP BY area.id
                    SQL,
                ['session' => $sessionId->toRfc4122()],
            );

        return array_map(
            static function (?string $json): array {
                /** @var list<int> $indexes */
                $indexes = json_decode($json ?? '[]', associative: true, flags: \JSON_THROW_ON_ERROR);

                return array_fill_keys($indexes, value: true);
            },
            $rows,
        );
    }

    public function save(Uuid $sessionId, string $areaId, BestSpeeds $bests): void
    {
        $this
            ->getEntityManager()
            ->getConnection()
            ->executeStatement(
                <<<'SQL'
                    INSERT INTO speed_session_area_best (session_id, area_id, best_100m, best_500m, best_1000m, best_1nm)
                    VALUES (:session, :area, :best100m, :best500m, :best1000m, :best1nm)
                    ON CONFLICT (session_id, area_id) DO UPDATE SET
                        best_100m = EXCLUDED.best_100m,
                        best_500m = EXCLUDED.best_500m,
                        best_1000m = EXCLUDED.best_1000m,
                        best_1nm = EXCLUDED.best_1nm
                    SQL,
                [
                    'session' => $sessionId->toRfc4122(),
                    'area' => $areaId,
                    'best100m' => $bests->best100m,
                    'best500m' => $bests->best500m,
                    'best1000m' => $bests->best1000m,
                    'best1nm' => $bests->best1nm,
                ],
            );
    }

    /**
     * The sessions that cross an area, but don't have their best speeds in it yet.
     *
     * @return list<string>
     */
    public function findIncompleteSessions(): array
    {
        /** @var list<string> */
        return $this
            ->getEntityManager()
            ->getConnection()
            ->fetchFirstColumn(<<<'SQL'
                SELECT DISTINCT session.id
                FROM speed_session session
                JOIN record_area area ON ST_Intersects(area.polygon::geometry, session.track::geometry)
                LEFT JOIN speed_session_area_best best ON best.session_id = session.id AND best.area_id = area.id
                WHERE best.session_id IS NULL
                ORDER BY session.id
                SQL);
    }

    public function deleteOfArea(Uuid $areaId): void
    {
        $this
            ->getEntityManager()
            ->getConnection()
            ->executeStatement('DELETE FROM speed_session_area_best WHERE area_id = :area', [
                'area' => $areaId->toRfc4122(),
            ]);
    }
}
