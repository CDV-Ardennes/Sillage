<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Tests\Support\FakeGarmin;
use App\Tests\Support\GarminTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;

#[CoversNothing]
final class GarminConnectionTest extends GarminTestCase
{
    public function testASailorConnectsTheirAccount(): void
    {
        $this->garmin('GET', 'connection');
        static::assertJsonContains(['connected' => false, 'activitiesShared' => false]);

        /** @var string $url */
        $url = $this->garmin('POST', 'connection')->toArray()['url'] ?? '';
        static::assertStringStartsWith('https://connect.garmin.com/oauth2Confirm?response_type=code&', $url);
        static::assertStringContainsString('client_id=test-client&', $url);
        static::assertStringContainsString('code_challenge_method=S256', $url);
        static::assertStringNotContainsString('verifier', $url);
        $this->connect();
        static::assertJsonContains(['connected' => true, 'activitiesShared' => true]);

        $answer = $this->garmin('GET', 'connection')->getContent();
        static::assertJsonContains(['connected' => true, 'activitiesShared' => true]);
        static::assertStringNotContainsString('access-1', $answer);
        static::assertStringNotContainsString(FakeGarmin::USER_ID, $answer);
    }

    public function testTheTokensAreEncryptedInTheDatabase(): void
    {
        $this->connect();

        $row = self::entityManager()->getConnection()->fetchAssociative('SELECT * FROM garmin_connection');
        static::assertIsArray($row);
        $content = json_encode($row, \JSON_THROW_ON_ERROR);
        static::assertStringNotContainsString('access-1', $content);
        static::assertStringNotContainsString('refresh-1', $content);
        static::assertStringNotContainsString(base64_encode('refresh-1'), $content);
    }

    public function testTheSailorCanRefuseToShareTheirActivities(): void
    {
        FakeGarmin::$permissions = ['HEALTH_EXPORT'];

        $this->connect();

        static::assertJsonContains(['connected' => true, 'activitiesShared' => false]);
    }
}
