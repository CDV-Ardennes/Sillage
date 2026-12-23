<?php

declare(strict_types=1);

namespace App\ApiResource;

use ApiPlatform\Doctrine\Orm\State\Options;
use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Get;
use App\Entity\Course;
use App\Entity\CourseDirection;
use Symfony\Component\ObjectMapper\Attribute\Map;
use Symfony\Component\Uid\Uuid;

/** One course. */
#[ApiResource(
    shortName: 'Course',
    operations: [
        new Get(uriTemplate: '/courses/{id}'),
    ],
    stateOptions: new Options(entityClass: Course::class),
)]
#[Map(source: Course::class)]
final readonly class CourseDetail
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
