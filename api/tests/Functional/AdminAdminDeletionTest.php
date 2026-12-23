<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Entity\Admin;
use App\Repository\AdminRepository;
use App\Tests\Support\AdminTestCase;
use App\Tests\Support\BatchDeletion;
use PHPUnit\Framework\Attributes\CoversNothing;
use Symfony\Component\DomCrawler\Crawler;
use Symfony\Component\Uid\Uuid;

#[CoversNothing]
final class AdminAdminDeletionTest extends AdminTestCase
{
    use BatchDeletion;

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

    public function testAnAdminRemovesSeveralAccesses(): void
    {
        self::entityManager()->persist(new Admin('eden@example.com'));
        self::entityManager()->flush();
        $list = $this->client->request('GET', '/admin/administrateurs');
        self::assertBatchConfirmation(
            "Retirer l’accès des adresses sélectionnées (%num_items%) à l’administration\u{202F}?",
            $list,
        );

        $this->batchDelete($list, $this->id(self::DOMINIQUE_EMAIL), $this->id('eden@example.com'));

        static::assertResponseRedirects();
        static::assertSame(1, $this->admins()->count());
        static::assertNotNull($this->admins()->findOneByEmail(self::CAMILLE_EMAIL));
    }

    public function testAdminsCannotSelectTheirOwnRow(): void
    {
        $rows = $this->client->request('GET', '/admin/administrateurs')->filter('tbody tr[data-id]');

        static::assertCount(2, $rows);
        $selectable = $rows->filter('input[type="checkbox"]')->extract(['value']);
        static::assertSame([$this->id(self::DOMINIQUE_EMAIL)->toRfc4122()], $selectable);
    }

    public function testASelectionWithTheirOwnAccessDeletesNothing(): void
    {
        $list = $this->client->request('GET', '/admin/administrateurs');

        $this->batchDelete($list, $this->id(self::DOMINIQUE_EMAIL), $this->id(self::CAMILLE_EMAIL));

        static::assertResponseStatusCodeSame(403);
        static::assertSame(2, $this->admins()->count());
    }

    private function delete(Crawler $list, string $email): void
    {
        $this->client->request('POST', $this->path($email), [
            'token' => $list->filter('#action-confirmation-form input[name="token"]')->attr('value'),
        ]);
    }

    private function path(string $email): string
    {
        return \sprintf('/admin/administrateurs/%s/delete', $this->id($email)->toRfc4122());
    }

    private function id(string $email): Uuid
    {
        $admin = $this->admins()->findOneByEmail($email);
        static::assertNotNull($admin);

        return $admin->id;
    }

    private function admins(): AdminRepository
    {
        self::entityManager()->clear();
        $admins = static::getContainer()->get(AdminRepository::class);
        static::assertInstanceOf(AdminRepository::class, $admins);

        return $admins;
    }
}
