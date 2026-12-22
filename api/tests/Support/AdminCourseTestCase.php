<?php

declare(strict_types=1);

namespace App\Tests\Support;

use App\Entity\Course;

/** Fills the form of a course. */
abstract class AdminCourseTestCase extends AdminTestCase
{
    protected static function course(string $name): ?Course
    {
        self::entityManager()->clear();

        return self::entityManager()->getRepository(Course::class)->findOneBy(['name' => $name]);
    }

    /** The value of a choice in the form, from its label. */
    protected function choice(string $label): string
    {
        return (string) $this->client
            ->request('GET', '/admin/parcours/new')
            ->filter(\sprintf('select[name="Course[direction]"] option:contains("%s")', $label))
            ->attr('value');
    }

    /** Two lines from the south to the north, at these distances from the west side. */
    protected static function lines(int ...$meters): string
    {
        return json_encode(
            [
                'type' => 'FeatureCollection',
                'features' => array_map(static fn(int $x): array => [
                    'type' => 'Feature',
                    'properties' => null,
                    'geometry' => [
                        'type' => 'LineString',
                        'coordinates' => [
                            [self::WEST + ($x / 71_555), self::LATITUDE - 0.001],
                            [self::WEST + ($x / 71_555), self::LATITUDE + 0.001],
                        ],
                    ],
                ], $meters),
            ],
            \JSON_THROW_ON_ERROR,
        );
    }
}
