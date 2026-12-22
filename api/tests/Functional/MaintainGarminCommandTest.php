<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Command\MaintainGarminCommand;
use App\Tests\Support\FakeGarmin;
use App\Tests\Support\GarminTestCase;
use PHPUnit\Framework\Attributes\CoversClass;
use Symfony\Bundle\FrameworkBundle\Console\Application;
use Symfony\Component\Clock\Test\ClockSensitiveTrait;
use Symfony\Component\Console\Tester\CommandTester;

#[CoversClass(MaintainGarminCommand::class)]
final class MaintainGarminCommandTest extends GarminTestCase
{
    use ClockSensitiveTrait;

    public function testItRenewsTheTokensBeforeTheirEnd(): void
    {
        $this->connect();
        $expiry = self::connections()[0]->refreshTokenExpiresAt;

        static::mockTime('+50 days');
        $this->maintain(0);
        static::assertEquals($expiry, self::connections()[0]->refreshTokenExpiresAt);

        static::mockTime('+61 days');
        $this->maintain(0);
        static::assertGreaterThan($expiry, self::connections()[0]->refreshTokenExpiresAt);

        // The new tokens work.
        $this->garmin('DELETE', 'connection');
        static::assertFalse(FakeGarmin::$isRegistered);
    }

    public function testItForgetsAConnectionThatGarminRefuses(): void
    {
        $this->connect();
        FakeGarmin::$isRegistered = false;

        static::mockTime('+61 days');
        $this->maintain(0);

        static::assertSame([], self::connections());
    }

    public function testItFailsWhenGarminDoesNotAnswer(): void
    {
        $this->connect();
        FakeGarmin::$isAvailable = false;

        static::mockTime('+61 days');
        $output = $this->maintain(1);

        static::assertStringContainsString('Connections renewed: 0 of 1', $output);
        static::assertCount(1, self::connections());
    }

    public function testItDeletesTheActivitiesAfterNinetyDays(): void
    {
        $this->connect();
        $this->notify(['activityDetails' => [
            self::activity(1, start: time() - (2 * 86_400)),
            self::activity(2, start: time() - 3600),
        ]]);

        static::mockTime('+89 days');
        $output = $this->maintain(0);

        static::assertStringContainsString('Old activities deleted: 1', $output);
        static::assertCount(1, self::activities());
    }

    private function maintain(int $expected): string
    {
        $tester = new CommandTester(new Application(static::bootKernel())->find('app:garmin:maintain'));
        static::assertSame($expected, $tester->execute([]));

        return $tester->getDisplay();
    }
}
