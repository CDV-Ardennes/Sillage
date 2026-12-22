<?php

declare(strict_types=1);

namespace App\Tests\Functional;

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

        $crawler = $this->client->request('GET', '/admin/marins');

        static::assertStringStartsWith('Pseudo Créé le Sessions Administrateur', $crawler->filter('thead')->text());
        static::assertSame(['0', 'Oui'], $this->cells(self::CAMILLE));
        static::assertSame(['2', 'Non'], $this->cells(self::DOMINIQUE));
        // The page never shows the "sub" of Coupée.
        static::assertStringNotContainsString(self::DOMINIQUE, $crawler->html());
        static::assertSelectorNotExists('a[href$="/admin/marins/new"]');
    }

    public function testTheListCanBeSearched(): void
    {
        $crawler = $this->client->request('GET', '/admin/marins', ['query' => 'domi']);

        static::assertSame(
            ['Dominique'],
            $crawler->filter('tbody td[data-column="nickname"]')->each(static fn(Crawler $cell): string => trim(
                $cell->text(),
            )),
        );
    }

    public function testAProfileCannotBeCreated(): void
    {
        $this->client->request('GET', '/admin/marins/new');

        static::assertResponseStatusCodeSame(403);
    }

    /** @return list<string> the number of sessions and the access */
    private function cells(string $subject): array
    {
        $row = $this->client
            ->getCrawler()
            ->filter(\sprintf('tr[data-id="%s"]', self::sailor($subject)->id->toRfc4122()));

        return [
            trim($row->filter('td[data-column="id"]')->text()),
            trim($row->filter('td[data-column="isAdmin"]')->text()),
        ];
    }
}
