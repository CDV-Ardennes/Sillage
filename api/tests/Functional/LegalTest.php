<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Controller\LegalController;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\DomCrawler\Crawler;

#[CoversClass(LegalController::class)]
final class LegalTest extends WebTestCase
{
    private const array PAGES = [
        '/mentions-legales' => 'Mentions légales',
        '/conditions-utilisation' => 'Conditions d’utilisation',
        '/confidentialite' => 'Politique de confidentialité',
    ];

    private KernelBrowser $client;

    #[\Override]
    protected function setUp(): void
    {
        $this->client = static::createClient();
    }

    /** @return iterable<string, array{string, string}> */
    public static function pages(): iterable
    {
        foreach (self::PAGES as $path => $title) {
            yield $path => [$path, $title];
        }
    }

    /** @return iterable<string, array{string}> */
    public static function paths(): iterable
    {
        foreach (array_keys(self::PAGES) as $path) {
            yield $path => [$path];
        }
    }

    #[DataProvider('pages')]
    public function testItIsReadableWithoutLoginNorCookie(string $path, string $title): void
    {
        $crawler = $this->client->request('GET', $path);

        static::assertResponseStatusCodeSame(200);
        static::assertResponseNotHasHeader('Set-Cookie');
        static::assertSame('fr', $crawler->filter('html')->attr('lang'));
        static::assertCount(1, $crawler->filter('h1'));
        static::assertSelectorTextSame('h1', $title);
        static::assertPageTitleSame($title . ' | Sillage');
        static::assertMatchesRegularExpression(
            '/^\d{4}-\d{2}-\d{2}$/',
            (string) $crawler->filter('main time')->attr('datetime'),
        );
    }

    #[DataProvider('pages')]
    public function testItLinksToTheThreePages(string $path, string $title): void
    {
        $crawler = $this->client->request('GET', $path);

        static::assertSame(array_keys(self::PAGES), $crawler->filter('footer a')->extract(['href']));
        static::assertSame([$title], $crawler->filter('footer a[aria-current="page"]')->extract(['_text']));
    }

    #[DataProvider('paths')]
    public function testItLoadsNothingFromAnotherSite(string $path): void
    {
        $crawler = $this->client->request('GET', $path);

        static::assertCount(0, $crawler->filter('script, iframe, style, [style]'));
        $resources = $crawler
            ->filter('link, [src]')
            ->each(static fn(Crawler $element): string => (string) ($element->attr('src') ?? $element->attr('href')));
        static::assertNotEmpty($resources);
        foreach ($resources as $resource) {
            static::assertMatchesRegularExpression('#^/[^/]#', $resource);
        }
        static::assertResponseHeaderSame(
            'Content-Security-Policy',
            "default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
        );
    }

    /** Google Play has this address. */
    public function testTheDeletionOfTheAccountHasItsOwnAddress(): void
    {
        $this->client->request('GET', '/confidentialite');
        static::assertSelectorTextSame('h2#supprimer-votre-compte', 'Supprimer votre compte');

        $links = $this->client
            ->request('GET', '/conditions-utilisation')
            ->filter('main a')
            ->each(static fn(Crawler $link): ?string => $link->attr('href'));
        static::assertContains('/confidentialite#supprimer-votre-compte', $links);
    }
}
