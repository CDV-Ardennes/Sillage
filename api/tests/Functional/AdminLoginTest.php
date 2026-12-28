<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Entity\Admin;
use App\Tests\Support\AdminTestCase;
use App\Tests\Support\FakeOidcProvider;
use PHPUnit\Framework\Attributes\CoversNothing;

#[CoversNothing]
final class AdminLoginTest extends AdminTestCase
{
    public function testAnAdminLogsInWithCoupee(): void
    {
        $this->coupee()->logIn($this->client, self::CAMILLE_EMAIL);
        static::assertResponseRedirects('http://localhost/admin');
        $this->client->followRedirects();
        $this->client->request('GET', '/admin');

        static::assertResponseIsSuccessful();
        static::assertSelectorTextContains('h1', 'Zones');
        static::assertSelectorTextContains('.user-menu-wrapper', self::CAMILLE_EMAIL);
    }

    public function testTheCaseOfTheEmailDoesNotMatter(): void
    {
        $this->coupee()->logIn($this->client, 'Camille@Example.com');
        $this->client->request('GET', '/admin/zones');

        static::assertResponseIsSuccessful();
    }

    public function testAnEmailThatCoupeeHasNotVerifiedCannotLogIn(): void
    {
        $this->coupee()->logIn($this->client, self::CAMILLE_EMAIL, isEmailVerified: false);
        static::assertResponseRedirects('http://localhost/admin/connexion/echec');

        $this->client->request('GET', '/admin/zones');
        static::assertNotEmpty(FakeOidcProvider::authorizationQuery($this->client));
    }

    public function testAPersonWithoutTheAccessIsRefusedAndCanLogOut(): void
    {
        $this->coupee()->logIn($this->client, self::DOMINIQUE_EMAIL);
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
        $this->coupee()->logIn($this->client, self::CAMILLE_EMAIL);
        $this->client->request('GET', '/admin/voileux');
        static::assertResponseIsSuccessful();

        $camille = self::entityManager()->getRepository(Admin::class)->findOneBy(['email' => self::CAMILLE_EMAIL]);
        static::assertNotNull($camille);
        self::entityManager()->remove($camille);
        self::entityManager()->flush();

        // The session is over. Coupée logs the person in again without asking anything, and the admin refuses them.
        $this->coupee()->logIn($this->client, self::CAMILLE_EMAIL);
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
        $this->coupee()->logIn($this->client, self::CAMILLE_EMAIL);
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
