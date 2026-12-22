<?php

declare(strict_types=1);

namespace App\DataFixtures;

use App\Entity\Course;
use App\Entity\CourseDirection;
use Doctrine\Bundle\FixturesBundle\Fixture;
use Doctrine\Persistence\ObjectManager;

/** The « Classique du Lac », on the lake of Vieilles-Forges: about 2,007 m between the lines. */
final class CourseFixtures extends Fixture
{
    #[\Override]
    public function load(ObjectManager $manager): void
    {
        $manager->persist(
            new Course(
                'Classique du Lac',
                [
                    'type' => 'LineString',
                    'coordinates' => [
                        [4.591_939, 49.873_891],
                        [4.590_103, 49.870_352],
                    ],
                ],
                [
                    'type' => 'LineString',
                    'coordinates' => [
                        [4.618_596, 49.868_369],
                        [4.616_961, 49.865_22],
                    ],
                ],
                CourseDirection::Any,
            ),
        );
        $manager->flush();
    }
}
