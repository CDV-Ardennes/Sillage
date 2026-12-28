<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Entity\Admin;
use App\Tests\Support\AdminTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;
use PHPUnit\Framework\Attributes\DataProvider;

/** The section of the admin that gives the access (ADR 0024). */
#[CoversNothing]
final class AdminAdminTest extends AdminTestCase
{
    #[\Override]
    protected function setUp(): void
    {
        parent::setUp();
        $this->logIn();
    }

    public function testAnAdminGivesTheAccessToAnEmail(): void
    {
        $this->add(' Embruns@Example.com ');

        static::assertResponseRedirects();
        $this->client->request('GET', '/admin/administrateurs');
        static::assertAnySelectorTextSame('td[data-column="email"]', 'embruns@example.com');
    }

    #[DataProvider('invalidEmails')]
    public function testAnInvalidEmailIsRefused(string $email, string $message): void
    {
        $this->add($email);

        static::assertResponseIsUnprocessable();
        static::assertSelectorTextSame('.invalid-feedback', $message);
        static::assertSame(1, self::entityManager()->getRepository(Admin::class)->count());
    }

    /** @return iterable<string, array{string, string}> */
    public static function invalidEmails(): iterable
    {
        yield 'already an admin' => ['CAMILLE@example.com', 'Cette adresse a déjà accès à l’administration.'];
        yield 'empty' => ['', 'Cette valeur ne doit pas être vide.'];
        yield 'a nickname' => ['Dominique', "Cette valeur n'est pas une adresse e-mail valide."];
    }

    public function testAnEmailCannotChange(): void
    {
        $camille = self::entityManager()->getRepository(Admin::class)->findOneBy(['email' => self::CAMILLE_EMAIL]);
        static::assertNotNull($camille);
        $this->client->request('GET', \sprintf('/admin/administrateurs/%s/edit', $camille->id->toRfc4122()));

        static::assertResponseStatusCodeSame(403);
    }

    private function add(string $email): void
    {
        $this->submitForm('/admin/administrateurs/new', 'Admin', ['email' => $email]);
    }
}
