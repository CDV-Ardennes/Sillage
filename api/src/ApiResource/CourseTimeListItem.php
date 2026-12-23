<?php

declare(strict_types=1);

namespace App\ApiResource;

use ApiPlatform\Metadata\ApiProperty;
use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\GetCollection;
use App\Entity\SailedDirection;
use App\State\CourseTimeProvider;
use Symfony\Component\Uid\Uuid;

/**
 * The best time of a session on a course that it completed (ADR 0025). Only for the sessions of the sailor who sends the
 * request.
 */
#[ApiResource(shortName: 'CourseTime', operations: [
    new GetCollection(
        uriTemplate: '/course_times',
        // The app shows them next to every session of the phone.
        paginationEnabled: false,
        provider: CourseTimeProvider::class,
    ),
])]
final readonly class CourseTimeListItem
{
    // @mago-expect lint:excessive-parameter-list - One parameter per field of the resource.
    public function __construct(
        public Uuid $sessionId,
        public Uuid $courseId,
        public string $courseName,
        /** In milliseconds. */
        public int $time,
        public SailedDirection $direction,
        /** @var list<CourseSplit> */
        #[ApiProperty(
            description: 'The time at each line between the first one and the last one, in the order sailed.',
            genId: false,
        )]
        public array $splits,
    ) {}
}
