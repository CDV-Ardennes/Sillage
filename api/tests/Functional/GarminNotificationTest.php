<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Tests\Support\FakeGarmin;
use App\Tests\Support\GarminTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;

#[CoversNothing]
final class GarminNotificationTest extends GarminTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->connect();
    }

    public function testNothingElseIsStored(): void
    {
        $this->notify(['activityDetails' => [self::activity()]]);

        $row = self::entityManager()->getConnection()->fetchAssociative('SELECT * FROM garmin_activity');
        static::assertIsArray($row);
        $content = json_encode($row, \JSON_THROW_ON_ERROR);
        static::assertStringNotContainsStringIgnoringCase('heart', $content);
        static::assertStringNotContainsString('142', $content);
        static::assertStringNotContainsString('150.2', $content);
        static::assertStringNotContainsString('Bairon', $content);
    }

    public function testOnlyTheSailingTypesAreStored(): void
    {
        $types = ['SAILING_V2', 'sailing', 'KITEBOARDING_V2', 'WIND_KITE_SURFING', 'OTHER', 'RUNNING', 'CYCLING'];
        $start = time() - 86_400;
        $activities = [];
        foreach ($types as $index => $type) {
            $activities[] = self::activity($index + 1, ['activityType' => $type], $start + (60 * $index));
        }

        $this->notify(['activityDetails' => $activities]);

        static::assertSame(
            ['sailing', 'sailing', 'kitesurfing', 'wind_kite_surfing', 'other'],
            array_map(static fn($activity) => $activity->sport->value, self::activities()),
        );
    }

    public function testAnOldActivityAnUnknownSailorAndAnActivityWithoutPointsAreDropped(): void
    {
        $this->notify(['activityDetails' => [
            self::activity(1, start: time() - (91 * 86_400)),
            self::activity(2, userId: 'unknown'),
            ['samples' => []] + self::activity(3),
        ]]);

        static::assertResponseStatusCodeSame(200);
        static::assertSame([], self::activities());
    }

    public function testThePermissionOfTheSailorChanges(): void
    {
        $this->notify([
            'userPermissionsChange' => [
                ['userId' => FakeGarmin::USER_ID, 'permissions' => ['HEALTH_EXPORT']],
            ],
        ]);
        $this->garmin('GET', 'connection');
        static::assertJsonContains(['connected' => true, 'activitiesShared' => false]);

        $this->notify([
            'userPermissionsChange' => [
                ['userId' => FakeGarmin::USER_ID, 'permissions' => ['ACTIVITY_EXPORT']],
            ],
        ]);
        $this->garmin('GET', 'connection');
        static::assertJsonContains(['activitiesShared' => true]);
    }

    public function testTheSailorDisconnectsAtGarmin(): void
    {
        $this->notify(['activityDetails' => [self::activity()]]);
        FakeGarmin::$isRegistered = false;

        $this->notify(['deregistrations' => [['userId' => FakeGarmin::USER_ID]]]);

        static::assertResponseStatusCodeSame(200);
        static::assertSame([], self::connections());
        static::assertSame([], self::activities());
    }

    public function testALateDisconnectionDoesNotEndTheNewConnection(): void
    {
        $this->notify(['deregistrations' => [['userId' => FakeGarmin::USER_ID]]]);

        static::assertResponseStatusCodeSame(200);
        static::assertCount(1, self::connections());
    }

    public function testGarminSendsTheDisconnectionAgainWhenItCannotConfirmIt(): void
    {
        FakeGarmin::$isAvailable = false;

        $this->notify(['deregistrations' => [['userId' => FakeGarmin::USER_ID]]]);

        static::assertResponseStatusCodeSame(503);
        static::assertCount(1, self::connections());
    }

    public function testANotificationNeedsTheSecret(): void
    {
        $this->notify(['activityDetails' => [self::activity()]], 'wrong');

        static::assertResponseStatusCodeSame(404);
        static::assertSame([], self::activities());
    }

    public function testANotificationThatIsNotJsonIsRefused(): void
    {
        static::createClient()->request('POST', '/garmin/webhook/test-webhook-secret', ['body' => '{']);

        static::assertResponseStatusCodeSame(400);
    }
}
