<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Tests\Support\FakeGarmin;
use App\Tests\Support\GarminTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;
use Symfony\Component\Clock\Test\ClockSensitiveTrait;

#[CoversNothing]
final class GarminLoginTest extends GarminTestCase
{
    use ClockSensitiveTrait;

    public function testALoginWorksOnce(): void
    {
        $state = $this->startLogin();
        $this->finish($state, 'wrong-code');
        static::assertResponseStatusCodeSame(400);

        $this->finish($state);

        static::assertResponseStatusCodeSame(400);
        static::assertSame([], self::connections());
    }

    public function testALoginEndsAfterTenMinutes(): void
    {
        $state = $this->startLogin();

        static::mockTime('+10 minutes');
        $this->finish($state);

        static::assertResponseStatusCodeSame(400);
    }

    public function testAnotherSailorCannotFinishTheLogin(): void
    {
        $this->finish($this->startLogin(), subject: self::DOMINIQUE);

        static::assertResponseStatusCodeSame(400);
        static::assertSame([], self::connections());
        static::assertSame([], FakeGarmin::$requests);
    }

    public function testAnAccountOfGarminHasOneSailor(): void
    {
        $this->connect();

        $this->finish($this->startLogin(self::DOMINIQUE), subject: self::DOMINIQUE);

        static::assertResponseStatusCodeSame(409);
        static::assertCount(1, self::connections());
    }

    public function testASailorHasOneAccountOfGarmin(): void
    {
        $this->connect();

        $this->garmin('POST', 'connection');

        static::assertResponseStatusCodeSame(409);
    }

    public function testTheLoginFailsWhenGarminDoesNotAnswer(): void
    {
        $state = $this->startLogin();
        FakeGarmin::$isAvailable = false;

        $this->finish($state);

        static::assertResponseStatusCodeSame(503);
        static::assertSame([], self::connections());
    }

    public function testTheCallbackGivesTheCodeToTheApp(): void
    {
        static::createClient()->request('GET', '/garmin/callback?code=a%26b&state=c');

        static::assertResponseRedirects('sillage://garmin?code=a%26b&state=c');
        static::assertResponseNotHasHeader('Set-Cookie');
    }

    public function testTheCallbackTellsTheRefusalToTheApp(): void
    {
        static::createClient()->request('GET', '/garmin/callback?state=c&code[]=a');

        static::assertResponseRedirects('sillage://garmin?error=refused');
    }

    private function finish(string $state, string $code = FakeGarmin::CODE, string $subject = self::CAMILLE): void
    {
        $this->garmin('PUT', 'connection', ['code' => $code, 'state' => $state], $subject);
    }
}
