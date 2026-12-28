<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Tests\Support\AdminTestCase;
use App\Tests\Support\FakeOidcProvider;
use PHPUnit\Framework\Attributes\CoversNothing;
use PHPUnit\Framework\Attributes\DataProvider;

#[CoversNothing]
final class AdminAccessTest extends AdminTestCase
{
    #[DataProvider('pages')]
    public function testWithoutLoginThePageLeadsToCoupee(string $path): void
    {
        $this->client->request('GET', $path);

        $query = FakeOidcProvider::authorizationQuery($this->client);
        static::assertSame('sillage', $query['client_id']);
        static::assertSame('http://localhost/oidc/check', $query['redirect_uri']);
        static::assertSame('S256', $query['code_challenge_method']);
    }

    #[DataProvider('pages')]
    public function testASailorWithoutTheAccessIsRefused(string $path): void
    {
        $this->logIn(self::DOMINIQUE_EMAIL, isAdmin: false);
        $this->client->request('GET', $path);

        self::assertRefused();
    }

    /** @return iterable<string, array{string}> */
    public static function pages(): iterable
    {
        yield 'home' => ['/admin'];
        yield 'areas' => ['/admin/zones'];
        yield 'new area' => ['/admin/zones/new'];
        yield 'sailors' => ['/admin/voileux'];
        yield 'admins' => ['/admin/administrateurs'];
        yield 'new admin' => ['/admin/administrateurs/new'];
    }

    public function testTheDevLoginOnlyExistsInDev(): void
    {
        $this->client->request('GET', '/admin/_dev/connexion/camille@example.com');

        static::assertResponseStatusCodeSame(404);
    }
}
