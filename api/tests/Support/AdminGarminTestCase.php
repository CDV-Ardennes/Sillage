<?php

declare(strict_types=1);

namespace App\Tests\Support;

use App\Garmin\Connector;
use App\Garmin\LoginStates;

/** Opens the admin with sailors who are connected to the fake Garmin. */
abstract class AdminGarminTestCase extends AdminTestCase
{
    #[\Override]
    protected function setUp(): void
    {
        parent::setUp();
        FakeGarmin::reset();
        $this->logIn();
    }

    #[\Override]
    protected function tearDown(): void
    {
        FakeGarmin::reset();
        parent::tearDown();
    }

    /** A Garmin account has one sailor. Only the last sailor to connect has tokens that work. */
    protected function connectToGarmin(string $subject, string $garminUserId = FakeGarmin::USER_ID): void
    {
        $connector = static::getContainer()->get(Connector::class);
        static::assertInstanceOf(Connector::class, $connector);
        $states = static::getContainer()->get(LoginStates::class);
        static::assertInstanceOf(LoginStates::class, $states);
        FakeGarmin::$userId = $garminUserId;
        $sailor = self::sailor($subject);
        $connector->finish($sailor, FakeGarmin::CODE, $states->start($sailor)[0]);
    }
}
