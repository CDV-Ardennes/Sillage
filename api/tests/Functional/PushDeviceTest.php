<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Entity\PushDevice;
use App\Tests\Support\FakeGarmin;
use App\Tests\Support\PushTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;
use PHPUnit\Framework\Attributes\TestWith;

#[CoversNothing]
final class PushDeviceTest extends PushTestCase
{
    public function testTheTokenIsSavedAndNeverSentBack(): void
    {
        $response = $this->register();

        static::assertResponseStatusCodeSame(204);
        static::assertSame('', $response->getContent());
        static::assertSame([self::ADDRESS => null], self::devices());

        $this->register();
        static::assertResponseStatusCodeSame(204);
        static::assertCount(1, self::devices());
    }

    public function testThePhoneChangesItsToken(): void
    {
        $this->register();
        $this->register(token: self::OTHER_ADDRESS);

        static::assertResponseStatusCodeSame(204);
        static::assertSame([self::OTHER_ADDRESS => null], self::devices());
    }

    public function testThePhoneOfAnotherSailorIsNotFound(): void
    {
        $this->register();

        $this->register(token: self::OTHER_ADDRESS, subject: self::DOMINIQUE);
        static::assertResponseStatusCodeSame(404);
        $this->unregister(subject: self::DOMINIQUE);
        static::assertResponseStatusCodeSame(404);

        static::assertSame([self::ADDRESS => null], self::devices());
    }

    public function testAPhoneThatChangesSailorHasOneRow(): void
    {
        $this->register();

        $this->register(self::OTHER_PHONE, subject: self::DOMINIQUE);

        static::assertResponseStatusCodeSame(204);
        $devices = self::entityManager()->getRepository(PushDevice::class)->findAll();
        static::assertCount(1, $devices);
        static::assertSame('Dominique', $devices[0]->user->nickname);
    }

    #[TestWith([''])]
    #[TestWith(['camille-phone'])]
    #[TestWith(["ExponentPushToken[camille]\n"])]
    public function testAnotherTextIsNotAToken(#[\SensitiveParameter] string $token): void
    {
        $this->register(token: $token);

        static::assertResponseStatusCodeSame(422);
        static::assertSame([], self::devices());
    }

    public function testItNeedsALogin(): void
    {
        static::createClient()->request('PUT', '/api/push_devices/' . self::PHONE, [
            'headers' => ['Content-Type' => 'application/ld+json'],
            'json' => ['token' => self::ADDRESS],
        ]);

        static::assertResponseStatusCodeSame(401);
    }

    public function testTheSailorEndsTheNotificationsOfOnePhone(): void
    {
        $this->register();
        $this->register(self::OTHER_PHONE, self::OTHER_ADDRESS);

        $this->unregister();
        static::assertResponseStatusCodeSame(204);
        static::assertSame([self::OTHER_ADDRESS => null], self::devices());

        $this->unregister();
        static::assertResponseStatusCodeSame(404);
    }

    public function testDisconnectingGarminEndsTheNotifications(): void
    {
        $this->register();

        $this->garmin('DELETE', 'connection');

        static::assertSame([], self::devices());
    }

    public function testDisconnectingAtGarminEndsTheNotifications(): void
    {
        $this->register();
        FakeGarmin::$isRegistered = false;

        $this->notify(['deregistrations' => [['userId' => FakeGarmin::USER_ID]]]);

        static::assertSame([], self::devices());
    }

    public function testDeletingTheAccountEndsTheNotifications(): void
    {
        $this->register();

        $this->send('DELETE');

        static::assertResponseStatusCodeSame(204);
        static::assertSame([], self::devices());
    }
}
