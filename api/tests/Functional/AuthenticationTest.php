<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use ApiPlatform\Test\ApiTestCase;
use App\Tests\Support\FakeOidcProvider;
use PHPUnit\Framework\Attributes\CoversNothing;
use PHPUnit\Framework\Attributes\DataProvider;

#[CoversNothing]
final class AuthenticationTest extends ApiTestCase
{
    protected static ?bool $alwaysBootKernel = true;

    #[DataProvider('protectedRequests')]
    public function testEveryResourceNeedsAToken(string $method, string $path): void
    {
        static::createClient()->request($method, $path);

        static::assertResponseStatusCodeSame(401);
    }

    /** @return iterable<string, array{string, string}> */
    public static function protectedRequests(): iterable
    {
        yield 'profile' => ['GET', '/api/me'];
        yield 'profile creation' => ['POST', '/api/me'];
        yield 'nickname change' => ['PATCH', '/api/me'];
        yield 'profile deletion' => ['DELETE', '/api/me'];
        yield 'record areas' => ['GET', '/api/record_areas'];
        yield 'speed sessions' => ['GET', '/api/speed_sessions'];
        yield 'speed session' => ['GET', '/api/speed_sessions/019b4622-6a00-7000-8000-000000000001'];
        yield 'speed session upload' => ['PUT', '/api/speed_sessions/019b4622-6a00-7000-8000-000000000001'];
        yield 'speed session deletion' => ['DELETE', '/api/speed_sessions/019b4622-6a00-7000-8000-000000000001'];
    }

    #[DataProvider('publicPaths')]
    public function testTheDocumentationIsPublic(string $path): void
    {
        static::createClient()->request('GET', $path);

        static::assertResponseIsSuccessful();
    }

    /** @return iterable<string, array{string}> */
    public static function publicPaths(): iterable
    {
        yield 'entrypoint' => ['/api'];
        yield 'documentation' => ['/api/docs'];
        yield 'JSON-LD context' => ['/api/contexts/Me'];
    }

    /** @param array<string, mixed> $claims */
    #[DataProvider('refusedClaims')]
    public function testATokenWithWrongClaimsIsRefused(array $claims): void
    {
        $this->assertRefused(FakeOidcProvider::accessToken('camille', $claims));
    }

    /** @return iterable<string, array{array<string, mixed>}> */
    public static function refusedClaims(): iterable
    {
        yield 'expired' => [['iat' => time() - 600, 'exp' => time() - 300]];
        yield 'another audience' => [['aud' => 'bosco']];
        // The ID token of the mobile app.
        yield 'the mobile app as audience' => [['aud' => 'sillage-app']];
        yield 'another issuer' => [['iss' => 'https://sso.test/realms/other']];
    }

    public function testATokenSignedWithAnotherKeyIsRefused(): void
    {
        $this->assertRefused(FakeOidcProvider::accessToken('camille', key: FakeOidcProvider::newKey()));
    }

    public function testATokenThatIsNotAJwtIsRefused(): void
    {
        $this->assertRefused('not-a-token');
    }

    private function assertRefused(#[\SensitiveParameter] string $token): void
    {
        static::createClient()->request('GET', '/api/record_areas', ['auth_bearer' => $token]);

        static::assertResponseStatusCodeSame(401);
    }
}
