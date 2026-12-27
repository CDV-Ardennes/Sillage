<?php

declare(strict_types=1);

namespace App\Tests\Support;

use App\Entity\PushDevice;
use Symfony\Contracts\HttpClient\ResponseInterface;

/** Registers phones at the API, with the fake Expo. Camille is connected to the fake Garmin. */
abstract class PushTestCase extends GarminTestCase
{
    protected const string PHONE = '0f0e8f4e-7a55-4c0e-9d5c-000000000001';
    protected const string OTHER_PHONE = '0f0e8f4e-7a55-4c0e-9d5c-000000000002';
    /** The tokens of the two phones. */
    protected const string ADDRESS = 'ExponentPushToken[camille-phone]';
    protected const string OTHER_ADDRESS = 'ExponentPushToken[other-phone]';

    #[\Override]
    protected function setUp(): void
    {
        parent::setUp();
        FakeExpo::reset();
        $this->connect();
    }

    #[\Override]
    protected function tearDown(): void
    {
        FakeExpo::reset();
        parent::tearDown();
    }

    protected function register(
        string $id = self::PHONE,
        #[\SensitiveParameter]
        string $token = self::ADDRESS,
        string $subject = self::CAMILLE,
    ): ResponseInterface {
        return static::createClient()->request('PUT', '/api/push_devices/' . $id, [
            'auth_bearer' => FakeOidcProvider::accessToken($subject),
            'headers' => ['Content-Type' => 'application/ld+json'],
            'json' => ['token' => $token],
        ]);
    }

    protected function unregister(string $id = self::PHONE, string $subject = self::CAMILLE): ResponseInterface
    {
        return static::createClient()->request('DELETE', '/api/push_devices/' . $id, [
            'auth_bearer' => FakeOidcProvider::accessToken($subject),
        ]);
    }

    /** @return array<string, string|null> the ticket of each phone, by token */
    protected static function devices(): array
    {
        $tickets = [];
        $devices = self::entityManager()->getRepository(PushDevice::class)->findBy([], ['id' => 'ASC']);
        foreach ($devices as $device) {
            $tickets[$device->token] = $device->ticketId;
        }

        return $tickets;
    }
}
