<?php

declare(strict_types=1);

namespace App\Repository;

use App\ApiResource\CourseSplit;
use App\ApiResource\CourseTimeListItem;
use App\Course\CourseTime;
use App\Course\Route;
use App\Entity\CourseDirection;
use App\Entity\SailedDirection;
use App\Entity\SpeedSessionCourseTime;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;
use Symfony\Component\Uid\Uuid;

/** @extends ServiceEntityRepository<SpeedSessionCourseTime> */
final class SpeedSessionCourseTimeRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, SpeedSessionCourseTime::class);
    }

    /** Without a time, the row says that the calculation is done. */
    public function save(Uuid $sessionId, Uuid $courseId, ?CourseTime $time): void
    {
        $this
            ->getEntityManager()
            ->getConnection()
            ->executeStatement(
                <<<'SQL'
                    INSERT INTO speed_session_course_time (session_id, course_id, time_ms, direction, splits)
                    VALUES (:session, :course, :time, :direction, :splits)
                    ON CONFLICT (session_id, course_id) DO UPDATE SET
                        time_ms = EXCLUDED.time_ms,
                        direction = EXCLUDED.direction,
                        splits = EXCLUDED.splits
                    SQL,
                [
                    'session' => $sessionId->toRfc4122(),
                    'course' => $courseId->toRfc4122(),
                    'time' => $time?->time,
                    'direction' => $time?->direction->value,
                    'splits' => json_encode($time->splits ?? [], \JSON_THROW_ON_ERROR),
                ],
            );
    }

    /**
     * The sessions that cross the first and the last lines of a course, but don't have their time on it yet.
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
                JOIN course ON ST_Intersects(ST_GeometryN(course.lines::geometry, 1), session.track::geometry)
                    AND ST_Intersects(
                        ST_GeometryN(course.lines::geometry, ST_NumGeometries(course.lines::geometry)),
                        session.track::geometry
                    )
                LEFT JOIN speed_session_course_time best ON best.session_id = session.id AND best.course_id = course.id
                WHERE best.session_id IS NULL
                ORDER BY session.id
                SQL);
    }

    public function deleteOfCourse(Uuid $courseId): void
    {
        $this
            ->getEntityManager()
            ->getConnection()
            ->executeStatement('DELETE FROM speed_session_course_time WHERE course_id = :course', [
                'course' => $courseId->toRfc4122(),
            ]);
    }

    /**
     * The times of a sailor, the newest session first. The sessions taken out of the rankings are there too.
     *
     * @return list<CourseTimeListItem>
     */
    public function findOfSailor(Uuid $sailorId): array
    {
        /** @var list<array{session_id: string, course_id: string, name: string, time_ms: int, direction: string, splits: string, course_direction: string, line_count: int}> $rows */
        $rows = $this
            ->getEntityManager()
            ->getConnection()
            ->fetchAllAssociative(
                <<<'SQL'
                    SELECT best.session_id, best.course_id, course.name, best.time_ms, best.direction,
                        best.splits, course.direction AS course_direction,
                        ST_NumGeometries(course.lines::geometry) AS line_count
                    FROM speed_session_course_time best
                    JOIN speed_session session ON session.id = best.session_id
                    JOIN course ON course.id = best.course_id
                    WHERE session.user_id = :sailor AND best.time_ms IS NOT NULL
                    ORDER BY session.started_at DESC, session.id DESC, course.name, course.id
                    SQL,
                ['sailor' => $sailorId->toRfc4122()],
            );

        return array_map(
            static fn(array $row): CourseTimeListItem => new CourseTimeListItem(
                Uuid::fromString($row['session_id']),
                Uuid::fromString($row['course_id']),
                $row['name'],
                $row['time_ms'],
                SailedDirection::from($row['direction']),
                self::toSplits($row),
            ),
            $rows,
        );
    }

    /**
     * The table only has the times: the direction and the lines of the course tell where they were taken.
     *
     * @param array{direction: string, splits: string, course_direction: string, line_count: int, ...} $row
     *
     * @return list<CourseSplit>
     */
    private static function toSplits(array $row): array
    {
        /** @var list<int> $times */
        $times = json_decode($row['splits'], associative: true, flags: \JSON_THROW_ON_ERROR);
        // A round trip computed before the split times has none (ADR 0025).
        if ([] === $times) {
            return [];
        }

        $direction = SailedDirection::from($row['direction']);
        $route = array_find(
            Route::findAll(CourseDirection::from($row['course_direction']), $row['line_count']),
            static fn(Route $route): bool => $route->direction === $direction,
        );

        return array_map(static fn(int $time, int $line): CourseSplit => new CourseSplit(match ($line) {
            0 => CourseSplit::START,
            $row['line_count'] - 1 => CourseSplit::FINISH,
            default => (string) $line,
        }, $time), $times, $route?->splitLines() ?? []);
    }
}
