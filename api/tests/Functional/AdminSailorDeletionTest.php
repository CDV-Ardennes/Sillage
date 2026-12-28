<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Entity\GarminConnection;
use App\Entity\SpeedSession;
use App\Entity\User;
use App\Tests\Support\AdminGarminTestCase;
use App\Tests\Support\FakeGarmin;
use PHPUnit\Framework\Attributes\CoversNothing;
use Symfony\Component\DomCrawler\Crawler;

#[CoversNothing]
final class AdminSailorDeletionTest extends AdminGarminTestCase
{
    public function testDeletingAProfileDeletesItsSessions(): void
    {
        self::session(self::DOMINIQUE);
        self::session(self::DOMINIQUE);
        $crawler = $this->client->request('GET', '/admin/voileux');
        static::assertStringContainsString(
            "Supprimer le profil de «\u{A0}Dominique\u{A0}» et ses 2 sessions\u{A0}?",
            $crawler->html(),
        );

        $this->delete($crawler, self::DOMINIQUE);

        static::assertResponseRedirects();
        static::assertSame(0, self::entityManager()->getRepository(User::class)->count());
        static::assertSame(0, self::entityManager()->getRepository(SpeedSession::class)->count());
    }

    public function testDeletingAProfileRemovesItsRegistrationAtGarmin(): void
    {
        $this->connectToGarmin(self::DOMINIQUE);

        $this->delete($this->client->request('GET', '/admin/voileux'), self::DOMINIQUE);

        static::assertResponseRedirects();
        static::assertFalse(FakeGarmin::$isRegistered);
        static::assertSame(0, self::entityManager()->getRepository(User::class)->count());
        static::assertSame(0, self::entityManager()->getRepository(GarminConnection::class)->count());
    }

    public function testTheProfileStaysWhenGarminDoesNotAnswer(): void
    {
        $this->connectToGarmin(self::DOMINIQUE);
        $crawler = $this->client->request('GET', '/admin/voileux');
        FakeGarmin::$isAvailable = false;

        $this->delete($crawler, self::DOMINIQUE);

        static::assertResponseRedirects();
        $this->client->followRedirect();
        static::assertSelectorTextContains('.alert-danger', 'Garmin ne répond pas');
        static::assertSame(1, self::entityManager()->getRepository(User::class)->count());
        static::assertSame(1, self::entityManager()->getRepository(GarminConnection::class)->count());
    }

    private function delete(Crawler $list, string $subject): void
    {
        $this->client->request('POST', $this->path($subject), [
            'token' => $list->filter('#action-confirmation-form input[name="token"]')->attr('value'),
        ]);
    }

    private function path(string $subject): string
    {
        return \sprintf('/admin/voileux/%s/delete', self::sailor($subject)->id->toRfc4122());
    }
}
