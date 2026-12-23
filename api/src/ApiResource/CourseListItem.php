<?php

declare(strict_types=1);

namespace App\ApiResource;

use ApiPlatform\Doctrine\Orm\State\Options;
use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\GetCollection;
use App\Entity\Course;
use App\Entity\CourseDirection;
use Symfony\Component\ObjectMapper\Attribute\Map;
use Symfony\Component\Uid\Uuid;

/** A course in the collection, with what the map needs to draw it. */
#[ApiResource(
    shortName: 'Course',
    operations: [
        new GetCollection(
            uriTemplate: '/courses',
            itemUriTemplate: '/courses/{id}',
            // The map shows every course.
            paginationEnabled: false,
            order: ['name' => 'ASC'],
        ),
    ],
    stateOptions: new Options(entityClass: Course::class),
)]
#[Map(source: Course::class)]
final readonly class CourseListItem
{
    /**
     * @param array{type: 'LineString', coordinates: list<array{float, float}>} $startLine GeoJSON line of two points,
     *                                                                                      longitude first
     * @param array{type: 'LineString', coordinates: list<array{float, float}>} $finishLine
     * @param list<array{type: 'LineString', coordinates: list<array{float, float}>}> $intermediateLines in order
     */
    // @mago-expect lint:excessive-parameter-list - One parameter per field of the resource.
    public function __construct(
        public Uuid $id,
        public string $name,
        public array $startLine,
        public array $finishLine,
        public array $intermediateLines,
        public CourseDirection $direction,
    ) {}
}
