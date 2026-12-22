<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Tests\Support\FakeGarmin;
use App\Tests\Support\GarminTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;
use Symfony\Component\Clock\Test\ClockSensitiveTrait;

#[CoversNothing]
final class GarminDisconnectionTest extends GarminTestCase
{
    use ClockSensitiveTrait;

    public function testDisconnectingRemovesTheRegistrationTheTokensAndTheActivities(): void
    {
        $this->connect();
        $this->notify(['activityDetails' => [self::activity()]]);

        $this->garmin('DELETE', 'connection');

        static::assertResponseStatusCodeSame(204);
        static::assertFalse(FakeGarmin::$isRegistered);
        static::assertSame([], self::connections());
        static::assertSame([], self::activities());
    }

    public function testTheSessionsStayAfterTheDisconnection(): void
    {
        $this->connect();
        $this->upload(['source' => 'garmin']);

        $this->garmin('DELETE', 'connection');

        static::assertCount(1, $this->savedSessions());
    }

    public function testDisconnectingWithoutAConnectionDoesNothing(): void
    {
        $this->garmin('DELETE', 'connection');

        static::assertResponseStatusCodeSame(204);
        static::assertSame([], FakeGarmin::$requests);
    }

    public function testDisconnectingRenewsAnOldToken(): void
    {
        $this->connect();

        static::mockTime('+2 days');
        $this->garmin('DELETE', 'connection');

        static::assertResponseStatusCodeSame(204);
        static::assertFalse(FakeGarmin::$isRegistered);
    }

    public function testDisconnectingRenewsARefusedToken(): void
    {
        $this->connect();
        FakeGarmin::revokeAccessToken();

        $this->garmin('DELETE', 'connection');

        static::assertResponseStatusCodeSame(204);
        static::assertFalse(FakeGarmin::$isRegistered);
    }

    public function testDisconnectingWorksWhenTheRegistrationIsAlreadyGone(): void
    {
        $this->connect();
        FakeGarmin::$isRegistered = false;

        $this->garmin('DELETE', 'connection');

        static::assertResponseStatusCodeSame(204);
        static::assertSame([], self::connections());
    }

    public function testDisconnectingWorksWhenGarminForbidsTheToken(): void
    {
        $this->connect();
        FakeGarmin::$isRegistered = false;
        FakeGarmin::$refusalStatus = 403;

        $this->garmin('DELETE', 'connection');

        static::assertResponseStatusCodeSame(204);
        static::assertSame([], self::connections());
    }

    public function testNothingIsDeletedWhenGarminDoesNotAnswer(): void
    {
        $this->connect();
        $this->notify(['activityDetails' => [self::activity()]]);
        FakeGarmin::$isAvailable = false;

        $this->garmin('DELETE', 'connection');
        static::assertResponseStatusCodeSame(503);
        $this->send('DELETE');
        static::assertResponseStatusCodeSame(503);

        $this->send('GET');
        static::assertResponseStatusCodeSame(200);
        static::assertCount(1, self::connections());
        static::assertCount(1, self::activities());
    }

    public function testDeletingTheProfileRemovesTheRegistration(): void
    {
        $this->connect();
        $this->notify(['activityDetails' => [self::activity()]]);

        $this->send('DELETE');

        static::assertResponseStatusCodeSame(204);
        static::assertFalse(FakeGarmin::$isRegistered);
        static::assertSame([], self::connections());
        static::assertSame([], self::activities());
    }
}
