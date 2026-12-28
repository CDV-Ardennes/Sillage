<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Controller\LandingController;
use PHPUnit\Framework\Attributes\CoversClass;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\DomCrawler\Crawler;

/** What a search engine finds on the landing page (ADR 0030). */
#[CoversClass(LandingController::class)]
final class LandingSearchTest extends WebTestCase
{
    private Crawler $page;

    #[\Override]
    protected function setUp(): void
    {
        $this->page = static::createClient()->request('GET', '/');
    }

    public function testItHasTheWordsThatPeopleSearchFor(): void
    {
        $text = $this->page->filter('main')->text();
        $description = (string) $this->page->filter('meta[name="description"]')->attr('content');

        foreach (['mesurez', 'vitesse', 'voile', 'records', 'CDV Ardennes'] as $words) {
            static::assertMatchesRegularExpression(\sprintf('/\b%s\b/iu', $words), $text);
            static::assertMatchesRegularExpression(\sprintf('/\b%s\b/iu', $words), $description);
        }
    }

    public function testItDescribesTheAppToTheSearchEngines(): void
    {
        /** @var array{'@context': string, '@graph': list<array<string, mixed>>} $data */
        $data = json_decode(
            $this->page->filter('head script[type="application/ld+json"]')->text(),
            associative: true,
            flags: \JSON_THROW_ON_ERROR,
        );

        static::assertSame('https://schema.org', $data['@context']);
        $items = array_column($data['@graph'], column_key: null, index_key: '@type');
        static::assertSame(['WebSite', 'Organization', 'MobileApplication'], array_keys($items));
        $publisher = $items['Organization'];
        $app = $items['MobileApplication'];
        static::assertSame('CDV Ardennes', $publisher['name']);
        static::assertSame(LandingController::APP_URL, $app['installUrl']);
        static::assertSame(['@type' => 'Offer', 'price' => '0', 'priceCurrency' => 'EUR'], $app['offers']);
        static::assertSame(['@id' => $publisher['@id']], $app['publisher']);
        static::assertArrayNotHasKey('aggregateRating', $app);
        static::assertSame($this->page->filter('meta[name="description"]')->attr('content'), $app['description']);
    }
}
