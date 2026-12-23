<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\ApiResource\MeDetail;
use App\Tests\Support\ProfileTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;

#[CoversNothing]
final class MeTest extends ProfileTestCase
{
    public function testThereIsNoProfileBeforeTheNickname(): void
    {
        $this->send('GET');
        static::assertResponseStatusCodeSame(404);

        $this->send('PATCH', 'Camille');
        static::assertResponseStatusCodeSame(404);

        $this->send('DELETE');
        static::assertResponseStatusCodeSame(404);
    }

    public function testTheProfileIsCreatedWithItsNickname(): void
    {
        $created = $this->send('POST', '  Camille 08 ')->toArray();

        static::assertResponseStatusCodeSame(201);
        static::assertMatchesResourceItemJsonSchema(MeDetail::class);
        static::assertSame('/api/me', $created['@id'] ?? null);
        static::assertSame('Camille 08', $created['nickname'] ?? null);

        $read = $this->send('GET')->toArray();
        static::assertResponseIsSuccessful();
        static::assertSame($created['id'] ?? null, $read['id'] ?? null);
        static::assertSame('Camille 08', $read['nickname'] ?? null);
    }

    public function testNoResponseTellsWhoTheSailorIs(): void
    {
        foreach ([['POST', 'Embruns'], ['GET', null], ['PATCH', 'Houle']] as [$method, $nickname]) {
            $response = $this->send($method, $nickname);

            static::assertResponseIsSuccessful();
            static::assertEqualsCanonicalizing(
                ['@context', '@id', '@type', 'id', 'nickname', 'club'],
                array_keys($response->toArray()),
            );
            static::assertStringNotContainsString(self::CAMILLE, $response->getContent());
        }
    }

    public function testAPersonHasOneProfile(): void
    {
        $this->send('POST', 'Camille');
        $this->send('POST', 'Embruns');

        static::assertResponseStatusCodeSame(409);
        static::assertSame('Camille', $this->send('GET')->toArray()['nickname'] ?? null);
    }

    public function testTheNicknameCanChange(): void
    {
        $profile = $this->send('POST', 'Camille')->toArray();

        // Their own nickname, in another case.
        $this->send('PATCH', 'camille');
        static::assertResponseIsSuccessful();
        static::assertMatchesResourceItemJsonSchema(MeDetail::class);

        $this->send('PATCH', 'Embruns');
        static::assertResponseIsSuccessful();
        static::assertJsonContains(['@id' => '/api/me', 'id' => $profile['id'] ?? null, 'nickname' => 'Embruns']);
        static::assertSame('Embruns', $this->send('GET')->toArray()['nickname'] ?? null);

        // The former nickname is free.
        $this->send('POST', 'Camille', self::DOMINIQUE);
        static::assertResponseStatusCodeSame(201);
    }

    public function testADeletedProfileCanBeCreatedAgain(): void
    {
        $profile = $this->send('POST', 'Camille')->toArray();

        $this->send('DELETE');
        static::assertResponseStatusCodeSame(204);
        $this->send('GET');
        static::assertResponseStatusCodeSame(404);

        $created = $this->send('POST', 'Camille')->toArray();
        static::assertResponseStatusCodeSame(201);
        static::assertNotSame($profile['id'] ?? null, $created['id'] ?? null);
    }
}
