<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Entity\GarminConnection;
use App\Entity\SpeedSession;
use App\Entity\User;
use App\Tests\Support\AdminGarminTestCase;
use App\Tests\Support\BatchDeletion;
use App\Tests\Support\FakeGarmin;
use PHPUnit\Framework\Attributes\CoversNothing;
use Symfony\Component\DomCrawler\Crawler;

#[CoversNothing]
final class AdminSailorBatchDeletionTest extends AdminGarminTestCase
{
    use BatchDeletion;

    private const string EDEN = '1f0c-eden';
    private const string LOU = '2a9b-lou';

    #[\Override]
    protected function setUp(): void
    {
        parent::setUp();
        self::entityManager()->persist(new User(self::EDEN, 'Eden'));
        self::entityManager()->persist(new User(self::LOU, 'Lou'));
        self::entityManager()->flush();
    }

    public function testDeletingSeveralProfilesDeletesTheirSessionsAndTheirRegistration(): void
    {
        self::session(self::DOMINIQUE);
        self::session(self::EDEN);
        self::session(self::LOU);
        $this->connectToGarmin(self::DOMINIQUE);
        $list = $this->list();
        self::assertBatchConfirmation(
            "Supprimer les profils sélectionnés (%num_items%) et toutes leurs sessions\u{202F}? La suppression est définitive.",
            $list,
        );

        $this->deleteAll($list, self::DOMINIQUE, self::EDEN);

        static::assertSelectorTextContains('.alert-success', '2 éléments supprimés.');
        static::assertSelectorNotExists('.alert-danger');
        static::assertSame(['Lou'], self::nicknames());
        static::assertSame(1, self::entityManager()->getRepository(SpeedSession::class)->count());
        static::assertFalse(FakeGarmin::$isRegistered);
    }

    public function testOnlyTheSailorsWithoutGarminAreDeletedWhenItDoesNotAnswer(): void
    {
        $this->connectToGarmin(self::DOMINIQUE);
        $this->connectToGarmin(self::EDEN, 'another-garmin-user');
        $list = $this->list();
        FakeGarmin::$isAvailable = false;
        FakeGarmin::$requests = [];

        $this->deleteAll($list, self::DOMINIQUE, self::EDEN, self::LOU);

        static::assertSelectorTextContains('.alert-success', '1 élément supprimé.');
        static::assertSelectorTextContains(
            '.alert-danger',
            "ces voileux n’ont pas été supprimés\u{A0}: Dominique, Eden. Réessayez plus tard.",
        );
        static::assertSame(['Dominique', 'Eden'], self::nicknames());
        static::assertSame(2, self::entityManager()->getRepository(GarminConnection::class)->count());
        // Each call can wait for 10 s: the second sailor stays without a new one.
        static::assertCount(1, FakeGarmin::$requests);
    }

    public function testTheMessageOfAFailureEscapesTheNicknames(): void
    {
        self::sailor(self::DOMINIQUE)->rename('<b id="x">Do</b>');
        self::entityManager()->flush();
        $this->connectToGarmin(self::DOMINIQUE);
        $list = $this->list();
        FakeGarmin::$isAvailable = false;

        $this->deleteAll($list, self::DOMINIQUE);

        static::assertSelectorTextContains('.alert-danger', '<b id="x">Do</b>');
        static::assertSelectorNotExists('.alert-success');
    }

    private function list(): Crawler
    {
        return $this->client->request('GET', '/admin/voileux');
    }

    private function deleteAll(Crawler $list, string ...$subjects): void
    {
        $this->batchDelete($list, ...array_map(static fn(string $subject) => self::sailor($subject)->id, $subjects));
        static::assertResponseRedirects();
        $this->client->followRedirect();
    }

    /** @return list<string> */
    private static function nicknames(): array
    {
        self::entityManager()->clear();
        $sailors = self::entityManager()->getRepository(User::class)->findBy([], ['nicknameCanonical' => 'ASC']);

        return array_map(static fn(User $sailor): string => $sailor->nickname, $sailors);
    }
}
