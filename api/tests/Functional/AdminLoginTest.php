<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Tests\Support\AdminTestCase;
use App\Tests\Support\FakeOidcProvider;
use PHPUnit\Framework\Attributes\CoversNothing;

#[CoversNothing]
final class AdminLoginTest extends AdminTestCase
{
    public function testAnAdminLogsInWithCoupee(): void
    {
        $this->coupee()->logIn($this->client, self::CAMILLE);
        static::assertResponseRedirects('http://localhost/admin');
        $this->client->followRedirects();
        $this->client->request('GET', '/admin');

        static::assertResponseIsSuccessful();
        static::assertSelectorTextContains('h1', 'Zones');
        // The menu of the user shows the nickname, not the "sub" of Coupée.
        static::assertSelectorTextContains('.user-menu-wrapper', 'Camille');
        static::assertStringNotContainsString(self::CAMILLE, (string) $this->client->getResponse()->getContent());
    }

    public function testAPersonWithoutAProfileIsRefusedAndCanLogOut(): void
    {
        $this->coupee()->logIn($this->client, 'nobody');
        $this->client->followRedirect();
        self::assertRefused();

        $this->client->clickLink('Se déconnecter');
        $location = (string) $this->client->getResponse()->headers->get('Location');
        static::assertStringStartsWith(FakeOidcProvider::ISSUER . '/protocol/openid-connect/logout?', $location);
        static::assertStringContainsString(urlencode('http://localhost/admin'), $location);

        $this->client->request('GET', '/admin');
        static::assertNotEmpty(FakeOidcProvider::authorizationQuery($this->client));
    }

    public function testRemovingTheAccessTakesEffectAtTheNextRequest(): void
    {
        $this->coupee()->logIn($this->client, self::CAMILLE);
        $this->client->request('GET', '/admin/marins');
        static::assertResponseIsSuccessful();

        self::sailor(self::CAMILLE)->revokeAdmin();
        self::entityManager()->flush();

        // The session is over. Coupée logs the person in again without asking anything, and the admin refuses them.
        $this->coupee()->logIn($this->client, self::CAMILLE);
        $this->client->followRedirect();
        self::assertRefused();
    }

    public function testALoginThatFailsCanBeTriedAgain(): void
    {
        $this->client->request('GET', '/oidc/check', ['state' => 'another', 'code' => 'code']);
        static::assertResponseRedirects('http://localhost/admin/connexion/echec');
        $this->client->followRedirect();

        static::assertSelectorTextSame('h1', 'Connexion impossible');
        static::assertSelectorExists('a[href="/admin"]');
    }

    public function testTheSessionOfTheAdminDoesNotOpenTheApi(): void
    {
        // Not loginUser(), which also logs the test client in to the API.
        $this->coupee()->logIn($this->client, self::CAMILLE);
        $this->client->request('GET', '/api/me');

        static::assertResponseStatusCodeSame(401);
    }

    private function coupee(): FakeOidcProvider
    {
        $coupee = static::getContainer()->get(FakeOidcProvider::class);
        static::assertInstanceOf(FakeOidcProvider::class, $coupee);

        return $coupee;
    }
}
