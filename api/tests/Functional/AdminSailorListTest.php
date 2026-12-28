<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Entity\User;
use App\Tests\Support\AdminTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;
use Symfony\Component\DomCrawler\Crawler;

#[CoversNothing]
final class AdminSailorListTest extends AdminTestCase
{
    #[\Override]
    protected function setUp(): void
    {
        parent::setUp();
        $this->logIn();
    }

    public function testTheListShowsTheSailors(): void
    {
        self::session(self::DOMINIQUE);
        self::session(self::DOMINIQUE);

        $crawler = $this->client->request('GET', '/admin/voileux');

        static::assertStringStartsWith('Pseudo Club Créé le Sessions', $crawler->filter('thead')->text());
        // Camille, who has no profile, isn't in the list.
        static::assertCount(1, $crawler->filter('tbody tr[data-id]'));
        static::assertSame('2', trim($crawler->filter('td[data-column="id"]')->text()));
        // The page never shows the "sub" of Coupée.
        static::assertStringNotContainsString(self::DOMINIQUE, $crawler->html());
        static::assertSelectorNotExists('a[href$="/admin/voileux/new"]');
    }

    public function testTheListCanBeSearched(): void
    {
        self::entityManager()->persist(new User('alix', 'Alix'));
        self::entityManager()->flush();

        $crawler = $this->client->request('GET', '/admin/voileux', ['query' => 'domi']);

        static::assertSame(
            ['Dominique'],
            $crawler->filter('tbody td[data-column="nickname"]')->each(static fn(Crawler $cell): string => trim(
                $cell->text(),
            )),
        );
    }

    public function testAProfileCannotBeCreated(): void
    {
        $this->client->request('GET', '/admin/voileux/new');

        static::assertResponseStatusCodeSame(403);
    }
}
