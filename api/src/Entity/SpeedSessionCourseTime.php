<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\SpeedSessionCourseTimeRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

/**
 * The best time of a session on a course, computed by the API (ADR 0025). There is one for each course whose first and
 * last lines are crossed, even without a valid run. SpeedSessionCourseTimeRepository writes them in SQL.
 */
#[ORM\Entity(repositoryClass: SpeedSessionCourseTimeRepository::class, readOnly: true)]
class SpeedSessionCourseTime
{
    public function __construct(
        #[ORM\Id]
        #[ORM\ManyToOne]
        #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
        public private(set) SpeedSession $session,
        #[ORM\Id]
        #[ORM\ManyToOne]
        #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
        public private(set) Course $course,
        /** In milliseconds. Null: the session has no valid run. */
        #[ORM\Column(name: 'time_ms', nullable: true)]
        public private(set) ?int $time,
        #[ORM\Column(length: 16, nullable: true)]
        public private(set) ?SailedDirection $direction,
        /**
         * In milliseconds since the start, in the order sailed (App\Course\Route::splitLines()). Empty without a valid run,
         * and for a course without a line between the first one and the last one.
         *
         * @var list<int>
         */
        #[ORM\Column(type: Types::JSONB)]
        public private(set) array $splits,
    ) {}
}
