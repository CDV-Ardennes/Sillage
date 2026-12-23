<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Tests\Support\GarminTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;

#[CoversNothing]
final class GarminActivityTest extends GarminTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->connect();
    }

    public function testAnActivityOfGarminIsOffered(): void
    {
        $start = time() - 86_400;
        $this->notify(['activityDetails' => [self::activity(start: $start)]]);
        static::assertResponseStatusCodeSame(200);

        $list = $this->garmin('GET', 'activities');

        static::assertJsonContains([
            'totalItems' => 1,
            'member' => [[
                '@type' => 'GarminActivity',
                'sport' => 'windsurfing',
                'device' => 'fenix 8',
                'distance' => 1234.5,
                'startedAt' => gmdate('Y-m-d\TH:i:sP', $start),
                'endedAt' => gmdate('Y-m-d\TH:i:sP', $start + 3),
                'ignored' => false,
            ]],
        ]);
        static::assertStringNotContainsString('fixes', $list->getContent());

        $detail = $this->garmin('GET', 'activities/' . self::activities()[0]->id->toRfc4122());
        $fix = static fn(int $second, int|float $latitude, int|float $speed): array => [
            'time' => ($start + $second) * 1000,
            'latitude' => $latitude,
            'longitude' => 4.72,
            'speed' => $speed,
            'accuracy' => null,
        ];
        static::assertEqualsWithDelta(
            [
                $fix(0, latitude: 49.77, speed: 5.25),
                $fix(1, latitude: 49.7701, speed: 6),
                $fix(3, latitude: 49.7703, speed: 0),
            ],
            $detail->toArray()['fixes'] ?? null,
            0.000_001,
        );
    }

    public function testANotificationReceivedTwiceChangesNothing(): void
    {
        $activity = self::activity();
        $this->notify(['activityDetails' => [$activity]]);
        $this->ignore(true);

        $this->notify(['activityDetails' => [$activity, $activity]]);

        static::assertResponseStatusCodeSame(200);
        static::assertCount(1, self::activities());
        static::assertTrue(self::activities()[0]->ignored);
    }

    public function testASailorIgnoresAnActivityThenBringsItBack(): void
    {
        $this->notify(['activityDetails' => [self::activity()]]);

        $this->ignore(true);
        static::assertResponseStatusCodeSame(200);
        static::assertJsonContains(['ignored' => true]);
        $this->garmin('GET', 'activities');
        static::assertJsonContains(['totalItems' => 1, 'member' => [['ignored' => true]]]);

        $this->ignore(false);
        static::assertJsonContains(['ignored' => false]);
    }

    public function testASailorCannotReachTheActivitiesOfAnotherSailor(): void
    {
        $this->notify(['activityDetails' => [self::activity()]]);
        $path = 'activities/' . self::activities()[0]->id->toRfc4122();

        $this->garmin('GET', 'activities', subject: self::DOMINIQUE);
        static::assertJsonContains(['totalItems' => 0]);
        $this->garmin('GET', $path, subject: self::DOMINIQUE);
        static::assertResponseStatusCodeSame(404);
        $this->garmin('PATCH', $path, ['ignored' => true], self::DOMINIQUE);
        static::assertResponseStatusCodeSame(404);
        static::assertFalse(self::activities()[0]->ignored);
    }

    public function testAnImportedActivityIsNotOfferedAgain(): void
    {
        $activity = self::activity();
        $this->notify(['activityDetails' => [$activity, self::activity(2)]]);
        $id = $this->idOf($activity);

        $this->upload(['source' => 'garmin'], $id);
        static::assertResponseStatusCodeSame(200);
        static::assertJsonContains(['source' => 'garmin']);
        static::assertCount(1, self::activities());

        $this->notify(['activityDetails' => [$activity]]);
        static::assertCount(1, self::activities());
        static::assertNotSame($id, self::activities()[0]->id->toRfc4122());
    }

    public function testDeletingASessionThatIsNotSentYetIgnoresItsActivity(): void
    {
        $activity = self::activity();
        $this->notify(['activityDetails' => [$activity, self::activity(2, start: time() - 3_600)]]);
        $id = $this->idOf($activity);

        $this->delete($id, self::DOMINIQUE);
        static::assertResponseStatusCodeSame(404);
        static::assertFalse(self::activities()[0]->ignored);

        $this->delete($id);
        static::assertResponseStatusCodeSame(204);
        static::assertSame([true, false], array_column(self::activities(), 'ignored'));
        // The phone didn't get the answer, and asks again.
        $this->delete($id);
        static::assertResponseStatusCodeSame(204);

        $this->notify(['activityDetails' => [$activity]]);
        static::assertTrue(self::activities()[0]->ignored);

        $this->ignore(false);
        static::assertJsonContains(['ignored' => false]);
        $this->upload(['source' => 'garmin'], $id);
        static::assertCount(1, $this->savedSessions());
    }

    public function testDeletingASessionAlreadySentLeavesNoActivity(): void
    {
        $activity = self::activity();
        $this->notify(['activityDetails' => [$activity]]);
        $id = $this->idOf($activity);
        $this->upload(['source' => 'garmin'], $id);

        $this->delete($id);

        static::assertResponseStatusCodeSame(204);
        static::assertSame([], self::activities());
        static::assertSame([], $this->savedSessions());
    }

    private function ignore(bool $ignored): void
    {
        $this->garmin('PATCH', 'activities/' . self::activities()[0]->id->toRfc4122(), ['ignored' => $ignored]);
    }

    private function idOf(array $activity): string
    {
        static::assertIsArray($activity['summary']);
        foreach (self::activities() as $saved) {
            if ($saved->startedAt->getTimestamp() === $activity['summary']['startTimeInSeconds']) {
                return $saved->id->toRfc4122();
            }
        }

        static::fail('The activity is not saved.');
    }
}
