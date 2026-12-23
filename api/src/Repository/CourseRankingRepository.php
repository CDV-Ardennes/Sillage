<?php

declare(strict_types=1);

namespace App\Repository;

use App\ApiResource\CourseRanking;
use App\ApiResource\CourseRankingEntry;
use App\Entity\BoatType;
use App\Entity\SailedDirection;
use Doctrine\DBAL\Connection;
use Symfony\Component\Uid\Uuid;

/** Reads the rankings of the courses (ADR 0025), with the rules of RankingRepository. */
final readonly class CourseRankingRepository
{
    private const int LENGTH = 100;

    /** %s: the join that filters the club. */
    private const string QUERY = <<<'SQL'
        WITH best AS (
            SELECT DISTINCT ON (session.user_id)
                session.user_id, session.id, session.started_at, course_time.time_ms, course_time.direction
            FROM speed_session session
            JOIN speed_session_course_time course_time
                ON course_time.session_id = session.id AND course_time.course_id = :course
            %s
            WHERE session.boat_type = :boatType AND session.ranked AND course_time.time_ms IS NOT NULL
            ORDER BY session.user_id, course_time.time_ms, session.started_at, session.id
        ), ranking AS (
            SELECT best.*, row_number() OVER (ORDER BY time_ms, started_at, id) AS rank FROM best
        )
        SELECT
            ranking.rank,
            sailor.nickname,
            club.name AS club,
            ranking.time_ms,
            to_char(ranking.started_at AT TIME ZONE 'Europe/Paris', 'YYYY-MM-DD') AS date,
            ranking.direction,
            sailor.id = :me AS is_me
        FROM ranking
        JOIN app_user sailor ON sailor.id = ranking.user_id
        LEFT JOIN club ON club.id = sailor.club_id
        WHERE ranking.rank <= :length OR sailor.id = :me
        ORDER BY ranking.rank
        SQL;

    /** Before the ranks are given, so that they are those inside the club. */
    private const string CLUB_JOIN = 'JOIN app_user member ON member.id = session.user_id AND member.club_id = :club';

    public function __construct(
        private Connection $connection,
    ) {}

    public function read(Uuid $courseId, BoatType $boatType, ?Uuid $clubId, Uuid $sailorId): CourseRanking
    {
        $parameters = [
            'course' => $courseId->toRfc4122(),
            'boatType' => $boatType->value,
            'me' => $sailorId->toRfc4122(),
            'length' => self::LENGTH,
        ];
        if (null !== $clubId) {
            $parameters['club'] = $clubId->toRfc4122();
        }

        /** @var list<array{rank: int, nickname: string, club: string|null, time_ms: int, date: string, direction: string, is_me: bool}> $rows */
        $rows = $this->connection->fetchAllAssociative(
            \sprintf(self::QUERY, null === $clubId ? '' : self::CLUB_JOIN),
            $parameters,
        );

        $entries = [];
        $me = null;
        foreach ($rows as $row) {
            $entry = new CourseRankingEntry(
                $row['rank'],
                $row['nickname'],
                $row['time_ms'],
                $row['date'],
                SailedDirection::from($row['direction']),
                $row['club'],
            );
            if ($row['rank'] <= self::LENGTH) {
                $entries[] = $entry;
            }

            if ($row['is_me']) {
                $me = $entry;
            }
        }

        return new CourseRanking($entries, $me);
    }
}
