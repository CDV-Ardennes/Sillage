<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Entity\Admin;
use App\Repository\AdminRepository;
use App\Tests\Support\AdminTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;
use Symfony\Component\DomCrawler\Crawler;

#[CoversNothing]
final class AdminAdminDeletionTest extends AdminTestCase
{
    #[\Override]
    protected function setUp(): void
    {
        parent::setUp();
        self::entityManager()->persist(new Admin(self::DOMINIQUE_EMAIL));
        self::entityManager()->flush();
        $this->logIn();
    }

    public function testAnAdminRemovesTheAccessOfAnother(): void
    {
        $list = $this->client->request('GET', '/admin/administrateurs');
        static::assertStringContainsString(
            "Retirer l’accès de «\u{A0}" . self::DOMINIQUE_EMAIL . "\u{A0}» à l’administration\u{A0}?",
            $list->html(),
        );

        $this->delete($list, self::DOMINIQUE_EMAIL);

        static::assertResponseRedirects();
        static::assertNull($this->admins()->findOneByEmail(self::DOMINIQUE_EMAIL));
        // The profile of the sailor stays.
        static::assertSame('Dominique', self::sailor(self::DOMINIQUE)->nickname);
    }

    public function testAdminsCannotRemoveTheirOwnAccess(): void
    {
        $list = $this->client->request('GET', '/admin/administrateurs');
        static::assertStringNotContainsString($this->path(self::CAMILLE_EMAIL), $list->html());

        $this->delete($list, self::CAMILLE_EMAIL);

        static::assertResponseStatusCodeSame(403);
        static::assertNotNull($this->admins()->findOneByEmail(self::CAMILLE_EMAIL));
    }

    private function delete(Crawler $list, string $email): void
    {
        $this->client->request('POST', $this->path($email), [
            'token' => $list->filter('#action-confirmation-form input[name="token"]')->attr('value'),
        ]);
    }

    private function path(string $email): string
    {
        $admin = $this->admins()->findOneByEmail($email);
        static::assertNotNull($admin);

        return \sprintf('/admin/administrateurs/%s/delete', $admin->id->toRfc4122());
    }

    private function admins(): AdminRepository
    {
        self::entityManager()->clear();
        $admins = static::getContainer()->get(AdminRepository::class);
        static::assertInstanceOf(AdminRepository::class, $admins);

        return $admins;
    }
}
