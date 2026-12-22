<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Entity\GarminConnection;
use App\Entity\SpeedSession;
use App\Entity\User;
use App\Garmin\Connector;
use App\Garmin\LoginStates;
use App\Tests\Support\AdminTestCase;
use App\Tests\Support\FakeGarmin;
use PHPUnit\Framework\Attributes\CoversNothing;
use Symfony\Component\DomCrawler\Crawler;

#[CoversNothing]
final class AdminSailorDeletionTest extends AdminTestCase
{
    #[\Override]
    protected function setUp(): void
    {
        parent::setUp();
        FakeGarmin::reset();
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
        static::assertSame(0, self::entityManager()->getRepository(User::class)->count());
        static::assertSame(0, self::entityManager()->getRepository(SpeedSession::class)->count());
    }

    public function testDeletingAProfileRemovesItsRegistrationAtGarmin(): void
    {
        $this->connectToGarmin();

        $this->delete($this->client->request('GET', '/admin/marins'), self::DOMINIQUE);

        static::assertResponseRedirects();
        static::assertFalse(FakeGarmin::$isRegistered);
        static::assertSame(0, self::entityManager()->getRepository(User::class)->count());
        static::assertSame(0, self::entityManager()->getRepository(GarminConnection::class)->count());
    }

    public function testTheProfileStaysWhenGarminDoesNotAnswer(): void
    {
        $this->connectToGarmin();
        $crawler = $this->client->request('GET', '/admin/marins');
        FakeGarmin::$isAvailable = false;

        $this->delete($crawler, self::DOMINIQUE);

        static::assertResponseRedirects();
        $this->client->followRedirect();
        static::assertSelectorTextContains('.alert-danger', 'Garmin ne répond pas');
        static::assertSame(1, self::entityManager()->getRepository(User::class)->count());
        static::assertSame(1, self::entityManager()->getRepository(GarminConnection::class)->count());
    }

    private function connectToGarmin(): void
    {
        $connector = static::getContainer()->get(Connector::class);
        static::assertInstanceOf(Connector::class, $connector);
        $states = static::getContainer()->get(LoginStates::class);
        static::assertInstanceOf(LoginStates::class, $states);
        $sailor = self::sailor(self::DOMINIQUE);
        $connector->finish($sailor, FakeGarmin::CODE, $states->start($sailor)[0]);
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
