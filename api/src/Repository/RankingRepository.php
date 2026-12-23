<?php

declare(strict_types=1);

namespace App\Repository;

use App\ApiResource\Ranking;
use App\ApiResource\RankingEntry;
use App\Entity\BoatType;
use App\Speed\ReferenceDistance;
use Doctrine\DBAL\Connection;
use Symfony\Component\Uid\Uuid;

/** Reads the rankings (ADR 0023). Nothing is stored: a session taken out leaves them at once. */
final readonly class RankingRepository
{
    private const int LENGTH = 100;

    /** %1$s: the table of the speeds. %2$s: its column for the distance. %3$s: the joins that filter the area and the club. */
    private const string QUERY = <<<'SQL'
        WITH best AS (
            SELECT DISTINCT ON (session.user_id)
                session.user_id, session.id, session.started_at, %1$s.%2$s AS speed
            FROM speed_session session
            %3$s
            WHERE session.boat_type = :boatType AND session.ranked AND %1$s.%2$s IS NOT NULL
            ORDER BY session.user_id, speed DESC, session.started_at, session.id
        ), ranking AS (
            SELECT best.*, row_number() OVER (ORDER BY speed DESC, started_at, id) AS rank FROM best
        )
        SELECT
            ranking.rank,
            sailor.nickname,
            club.name AS club,
            ranking.speed,
            to_char(ranking.started_at AT TIME ZONE 'Europe/Paris', 'YYYY-MM-DD') AS date,
            sailor.id = :me AS is_me
        FROM ranking
        JOIN app_user sailor ON sailor.id = ranking.user_id
        LEFT JOIN club ON club.id = sailor.club_id
        WHERE ranking.rank <= :length OR sailor.id = :me
        ORDER BY ranking.rank
        SQL;

    private const string AREA_JOIN = 'JOIN speed_session_area_best area_best ON area_best.session_id = session.id AND area_best.area_id = :area';

    /** Before the ranks are given, so that they are those inside the club. */
    private const string CLUB_JOIN = 'JOIN app_user member ON member.id = session.user_id AND member.club_id = :club';

    public function __construct(
        private Connection $connection,
    ) {}

    /** Without an area, the best speeds are those sent by the phones, inside an area or not. */
    public function read(
        BoatType $boatType,
        ReferenceDistance $distance,
        ?Uuid $areaId,
        ?Uuid $clubId,
        Uuid $sailorId,
    ): Ranking {
        $joins = [];
        $parameters = ['boatType' => $boatType->value, 'me' => $sailorId->toRfc4122(), 'length' => self::LENGTH];
        if (null !== $areaId) {
            $joins[] = self::AREA_JOIN;
            $parameters['area'] = $areaId->toRfc4122();
        }

        if (null !== $clubId) {
            $joins[] = self::CLUB_JOIN;
            $parameters['club'] = $clubId->toRfc4122();
        }

        $query = \sprintf(
            self::QUERY,
            null === $areaId ? 'session' : 'area_best',
            $distance->column(),
            implode(' ', $joins),
        );

        /** @var list<array{rank: int, nickname: string, club: string|null, speed: float, date: string, is_me: bool}> $rows */
        $rows = $this->connection->fetchAllAssociative($query, $parameters);

        $entries = [];
        $me = null;
        foreach ($rows as $row) {
            $entry = new RankingEntry($row['rank'], $row['nickname'], $row['speed'], $row['date'], $row['club']);
            if ($row['rank'] <= self::LENGTH) {
                $entries[] = $entry;
            }

            if ($row['is_me']) {
                $me = $entry;
            }
        }

        return new Ranking($entries, $me);
    }
}
