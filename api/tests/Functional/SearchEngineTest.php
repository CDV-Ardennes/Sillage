<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Controller\SearchEngineController;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\DomCrawler\Crawler;
use Symfony\Component\Routing\RouterInterface;

#[CoversClass(SearchEngineController::class)]
final class SearchEngineTest extends WebTestCase
{
    /** The addresses that a browser can open, and that aren't pages to find in a search engine. */
    private const array NOT_IN_THE_SITEMAP = [
        '/contact/merci',
        '/garmin/callback',
        '/healthz',
        '/llms.txt',
        '/logos/{id}',
        '/robots.txt',
        '/sitemap.xml',
    ];

    private KernelBrowser $client;

    #[\Override]
    protected function setUp(): void
    {
        $this->client = static::createClient();
    }

    /** @return iterable<string, array{string, string}> */
    public static function files(): iterable
    {
        yield 'robots.txt' => ['/robots.txt', 'text/plain; charset=UTF-8'];
        yield 'sitemap.xml' => ['/sitemap.xml', 'application/xml; charset=UTF-8'];
        yield 'llms.txt' => ['/llms.txt', 'text/plain; charset=UTF-8'];
    }

    #[DataProvider('files')]
    public function testARobotReadsTheFile(string $path, string $type): void
    {
        $this->client->request('GET', $path);

        static::assertResponseStatusCodeSame(200);
        static::assertResponseHeaderSame('Content-Type', $type);
        static::assertResponseNotHasHeader('Set-Cookie');
    }

    public function testEveryRobotIsAllowedAndFindsTheSitemap(): void
    {
        static::assertSame(
            "User-agent: *\nAllow: /\n\nSitemap: http://localhost/sitemap.xml\n",
            $this->read('/robots.txt'),
        );
    }

    public function testThePagesOfTheSitemapCanBeIndexed(): void
    {
        foreach ($this->sitemap() as $address) {
            $page = $this->client->request('GET', $address);

            static::assertResponseStatusCodeSame(200, $address);
            static::assertResponseNotHasHeader('X-Robots-Tag', $address);
            static::assertSame($address, $page->filter('link[rel="canonical"]')->attr('href'));
        }
    }

    /** The contact form is the only public way to write. The law asks for the phone number in the legal notice only. */
    public function testNoPageGivesAnEmailAddressNorThePhoneNumber(): void
    {
        foreach ([...$this->sitemap(), '/contact/merci', '/llms.txt'] as $address) {
            $content = $this->read($address);

            static::assertDoesNotMatchRegularExpression('/mailto:|[\w.+-]@[\w-]+\.\w/', $content, $address);
            static::assertSame(
                str_ends_with($address, '/mentions-legales'),
                1 === preg_match('/310931168|03.10.93/u', $content),
                $address,
            );
        }
    }

    /** A new page goes in the sitemap, or in the list of this test. */
    public function testNoPageIsForgotten(): void
    {
        $router = static::getContainer()->get(RouterInterface::class);
        static::assertInstanceOf(RouterInterface::class, $router);
        $paths = [];
        foreach ($router->getRouteCollection()->all() as $route) {
            $isPage = [] === $route->getMethods() || \in_array('GET', $route->getMethods(), strict: true);
            if ($isPage && 1 !== preg_match('#^/(api|admin|oidc|_\w+)(/|\.|\{|$)#', $route->getPath())) {
                $paths[] = $route->getPath();
            }
        }
        $expected = [
            ...self::NOT_IN_THE_SITEMAP,
            ...array_map(static fn(string $address): string => substr(
                $address,
                \strlen('http://localhost'),
            ), $this->sitemap()),
        ];

        static::assertEqualsCanonicalizing($expected, $paths);
    }

    public function testTheAssistantsReadTheTextsOfTheLandingPage(): void
    {
        $summary = $this->read('/llms.txt');

        static::assertStringStartsWith("# Sillage\n\n> Mesurez votre vitesse à la voile", $summary);
        static::assertStringContainsString('(http://localhost/confidentialite)', $summary);
        static::assertStringContainsString(
            '(https://play.google.com/store/apps/details?id=fr.cdvardennes.sillage)',
            $summary,
        );
        // A missing key would show itself.
        static::assertDoesNotMatchRegularExpression('/\b(site|contact)\.\w+/', $summary);
        $features = $this->client->request('GET', '/')->filter('.features__list li');
        static::assertGreaterThan(0, $features->count());
        $features->each(static function (Crawler $feature) use ($summary): void {
            static::assertStringContainsString($feature->filter('h3')->text(normalizeWhitespace: false), $summary);
            static::assertStringContainsString($feature->filter('p')->text(normalizeWhitespace: false), $summary);
        });
    }

    private function read(string $path): string
    {
        $this->client->request('GET', $path);

        return (string) $this->client->getResponse()->getContent();
    }

    /** @return non-empty-list<string> */
    private function sitemap(): array
    {
        $sitemap = new \SimpleXMLElement($this->read('/sitemap.xml'));
        $addresses = [];
        foreach ($sitemap->url as $url) {
            $addresses[] = (string) $url->loc;
        }
        static::assertNotEmpty($addresses);

        return $addresses;
    }
}
