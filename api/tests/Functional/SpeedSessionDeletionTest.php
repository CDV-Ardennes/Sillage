<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Entity\SpeedSessionAreaBest;
use App\Entity\SpeedSessionCourseTime;
use App\Tests\Support\CourseTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;

#[CoversNothing]
final class SpeedSessionDeletionTest extends CourseTestCase
{
    public function testTheNextBestSessionOfTheSailorTakesThePlaceOfADeletedOne(): void
    {
        $this->upload(['best100m' => 40, 'fixes' => self::sailCourse(25)]);
        $this->upload(['best100m' => 18.2, 'fixes' => self::sailCourse(40)], self::SECOND);
        static::assertSame([['Camille', 40.0]], $this->lines());
        // 8 m/s, in knots.
        static::assertSame([['Camille', 15.55]], $this->lines(['area' => $this->areaId]));
        static::assertSame([['Camille', 25_000]], $this->times());

        $this->delete();

        static::assertResponseStatusCodeSame(204);
        static::assertSame([['Camille', 18.2]], $this->lines());
        // 5 m/s, in knots.
        static::assertSame([['Camille', 9.72]], $this->lines(['area' => $this->areaId]));
        static::assertSame([['Camille', 40_000]], $this->times());
    }

    public function testNothingIsLeftOfADeletedSession(): void
    {
        $this->upload(['fixes' => self::sailCourse(40)]);
        static::assertGreaterThan(0, self::countResults());

        $this->delete();

        static::assertSame([], $this->savedSessions());
        static::assertSame(0, self::countResults());
        $this->read('/' . self::FIRST);
        static::assertResponseStatusCodeSame(404);
        static::assertSame([], $this->lines());

        $this->delete();
        static::assertResponseStatusCodeSame(404);
    }

    public function testTheSessionOfAnotherSailorCannotBeDeleted(): void
    {
        $this->upload();

        $this->delete(subject: self::DOMINIQUE);
        static::assertResponseStatusCodeSame(404);
        $this->delete(self::SECOND);
        static::assertResponseStatusCodeSame(404);
        $this->delete('not-a-uuid');
        static::assertResponseStatusCodeSame(404);

        static::assertCount(1, $this->savedSessions());
    }

    public function testADeletedSessionCanBeSentAgain(): void
    {
        $this->upload(['source' => 'file', 'boatType' => 'windsurf']);
        $this->rank(ranked: false);
        $this->delete();

        $this->upload(['source' => 'file']);

        static::assertResponseStatusCodeSame(200);
        // The first version is forgotten.
        static::assertJsonContains(['boatType' => 'windfoil', 'ranked' => true]);
        static::assertCount(1, $this->savedSessions());
    }

    /** The best speeds in the areas, and the times on the courses. */
    private static function countResults(): int
    {
        $entityManager = self::entityManager();

        return (
            $entityManager->getRepository(SpeedSessionAreaBest::class)->count(['session' => self::FIRST])
            + $entityManager->getRepository(SpeedSessionCourseTime::class)->count(['session' => self::FIRST])
        );
    }
}
