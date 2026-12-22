<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Entity\SpeedSession;
use App\Entity\User;
use App\Tests\Support\AdminTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;
use Symfony\Component\DomCrawler\Crawler;

#[CoversNothing]
final class AdminSailorDeletionTest extends AdminTestCase
{
    #[\Override]
    protected function setUp(): void
    {
        parent::setUp();
        $this->logIn();
    }

    public function testDeletingAProfileDeletesItsSessions(): void
    {
        self::session(self::DOMINIQUE);
        self::session(self::DOMINIQUE);
        $crawler = $this->client->request('GET', '/admin/marins');
        static::assertStringContainsString(
            "Supprimer le profil de «\u{A0}Dominique\u{A0}» et ses 2 sessions\u{A0}?",
            $crawler->html(),
        );

        $this->delete($crawler, self::DOMINIQUE);

        static::assertResponseRedirects();
        static::assertSame(1, self::entityManager()->getRepository(User::class)->count());
        static::assertSame(0, self::entityManager()->getRepository(SpeedSession::class)->count());
    }

    public function testAdminsCannotDeleteTheirOwnProfile(): void
    {
        $crawler = $this->client->request('GET', '/admin/marins');
        static::assertStringNotContainsString($this->path(self::CAMILLE), $crawler->html());

        $this->delete($crawler, self::CAMILLE);

        static::assertResponseStatusCodeSame(403);
        static::assertSame('Camille', self::sailor(self::CAMILLE)->nickname);
    }

    private function delete(Crawler $list, string $subject): void
    {
        $this->client->request('POST', $this->path($subject), [
            'token' => $list->filter('#action-confirmation-form input[name="token"]')->attr('value'),
        ]);
    }

    private function path(string $subject): string
    {
        return \sprintf('/admin/marins/%s/delete', self::sailor($subject)->id->toRfc4122());
    }
}
