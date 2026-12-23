<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Command\ComputeCourseTimesCommand;
use App\Course\CourseTimeUpdater;
use App\Tests\Support\CourseTestCase;
use PHPUnit\Framework\Attributes\CoversClass;
use Symfony\Bundle\FrameworkBundle\Console\Application;
use Symfony\Component\Console\Tester\CommandTester;
use Symfony\Component\Uid\Uuid;

#[CoversClass(ComputeCourseTimesCommand::class)]
#[CoversClass(CourseTimeUpdater::class)]
final class ComputeCourseTimesCommandTest extends CourseTestCase
{
    public function testTheSessionsThatWereThereBeforeACourseGetTheirTimes(): void
    {
        $this->upload(['fixes' => self::sailCourse(40)]);
        // It crosses the two lines, but its time isn't known at the last one.
        $this->upload(['fixes' => [...self::sail(50, 5, 45), ...self::sail(320, 5, 5, 55)]], self::SECOND);
        $course = $this->createCourse();
        static::assertSame([], $this->times(['course' => $course]));

        static::assertStringContainsString('2 session(s) computed.', $this->execute());

        static::assertSame([['Camille', 40_000]], $this->times(['course' => $course]));
        // Nothing is left to do, even for a session without a time.
        static::assertStringContainsString('0 session(s) computed.', $this->execute());
    }

    public function testACourseThatChangedIsComputedAgain(): void
    {
        $this->upload(['fixes' => self::sailCourse(40)]);
        self::entityManager()
            ->getConnection()
            ->executeStatement('UPDATE course SET lines = ST_GeomFromGeoJSON(:lines)::geography WHERE id = :id', [
                'lines' => json_encode(self::courseLines(200, 300), \JSON_THROW_ON_ERROR),
                'id' => $this->courseId,
            ]);

        $this->execute(['--course' => $this->courseId]);

        static::assertSame([['Camille', 20_000]], $this->times());
    }

    public function testAnUnknownCourseIsRefused(): void
    {
        $this->execute(['--course' => Uuid::v7()->toRfc4122()], 1);
        $this->execute(['--course' => 'lake'], 1);
    }

    /** @param array<string, string> $input */
    private function execute(array $input = [], int $expectedStatus = 0): string
    {
        $kernel = static::bootKernel();
        $tester = new CommandTester(new Application($kernel)->find('app:course-times:compute'));

        static::assertSame($expectedStatus, $tester->execute($input));

        return $tester->getDisplay();
    }
}
