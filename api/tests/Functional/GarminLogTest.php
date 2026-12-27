<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Tests\Support\GarminLog;
use App\Tests\Support\GarminTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;

#[CoversNothing]
final class GarminLogTest extends GarminTestCase
{
    public function testItTellsWhatHappensToEachActivity(): void
    {
        $this->connect();

        $this->notify(['activityDetails' => [
            self::activity(1),
            self::activity(1),
            self::activity(2, ['activityType' => 'RUNNING']),
            self::activity(3, start: time() - (91 * 86_400)),
            self::activity(4, userId: 'unknown'),
            ['samples' => []] + self::activity(5),
        ]]);

        // The reader goes first, then the handler.
        static::assertSame(
            [
                'A notification of Garmin was received: activityDetails',
                'An activity of Garmin has a type that is not imported: RUNNING',
                'An activity of Garmin has no position. Fields of a point: ',
                'An activity of Garmin was saved, with 3 points',
                'An activity of Garmin was already received, with 3 points',
                'An activity of Garmin is too old',
                'An activity of Garmin is from a sailor who is not connected',
            ],
            GarminLog::$messages,
        );
    }

    public function testItTellsTheRefusedNotifications(): void
    {
        $this->notify([], 'wrong');
        static::createClient()->request('POST', '/garmin/webhook/test-webhook-secret', ['body' => '{']);

        static::assertSame(
            ['A notification of Garmin has a wrong secret', 'A notification of Garmin is not JSON'],
            GarminLog::$messages,
        );
    }
}
