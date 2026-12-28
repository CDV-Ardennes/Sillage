<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Site\NotFoundListener;
use App\Tests\Support\PublicPageTestCase;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;

#[CoversClass(NotFoundListener::class)]
final class NotFoundPageTest extends PublicPageTestCase
{
    private KernelBrowser $client;

    #[\Override]
    protected function setUp(): void
    {
        $this->client = static::createClient();
    }

    /** @return iterable<string, array{string}> */
    public static function unknownAddresses(): iterable
    {
        yield 'no route' => ['/nimporte-quoi'];
        yield 'under a page' => ['/contact/nimporte-quoi'];
        yield 'a route, without its item' => ['/logos/0198c0de-0000-7000-8000-000000000000'];
        yield 'in the admin' => ['/admin/nimporte-quoi'];
        yield 'in the API, opened in a browser' => ['/api/nimporte-quoi'];
    }

    #[DataProvider('unknownAddresses')]
    public function testABrowserGetsThePageInFrench(string $path): void
    {
        $page = $this->client->request('GET', $path);

        static::assertResponseStatusCodeSame(404);
        static::assertResponseNotHasHeader('Set-Cookie');
        static::assertSame('fr', $page->filter('html')->attr('lang'));
        static::assertPageTitleSame('Page introuvable | Sillage');
        static::assertCount(1, $page->filter('h1'));
        static::assertSelectorTextSame('h1', 'Cette page a pris le large.');
        static::assertSelectorTextContains('main', 'Erreur 404');
        static::assertLoadsNothingFromAnotherSite($page);
    }

    public function testItLeadsBackToTheLandingPage(): void
    {
        $link = $this->client->request('GET', '/nimporte-quoi')->filter('main a');

        static::assertCount(1, $link);
        static::assertSame('/', $link->attr('href'));
        static::assertSame("Rentrer au port\u{a0}: retour à l’accueil", $link->text());
    }

    /** A page added later at this address must appear at once. */
    public function testNobodyKeepsIt(): void
    {
        $page = $this->client->request('GET', '/nimporte-quoi');

        static::assertResponseHeaderSame('Cache-Control', 'no-cache, private');
        static::assertSame('noindex', $page->filter('meta[name="robots"]')->attr('content'));
        static::assertCount(0, $page->filter('link[rel="canonical"], meta[property="og:url"]'));
    }

    /** @return iterable<string, array{string, string}> */
    public static function otherRequests(): iterable
    {
        yield 'JSON' => ['GET', 'application/json'];
        yield 'JSON-LD' => ['GET', 'application/ld+json'];
        yield 'another method' => ['POST', 'application/json'];
    }

    #[DataProvider('otherRequests')]
    public function testAnApplicationStillGetsAnErrorInJson(string $method, string $accept): void
    {
        $this->client->request($method, '/api/nimporte-quoi', server: ['HTTP_ACCEPT' => $accept]);

        static::assertResponseStatusCodeSame(404);
        static::assertStringContainsString('json', (string) $this->client->getResponse()->headers->get('Content-Type'));
        static::assertJson((string) $this->client->getResponse()->getContent());
    }

    public function testTheOtherPagesKeepTheirAddress(): void
    {
        $page = $this->client->request('GET', '/contact');

        static::assertSame('http://localhost/contact', $page->filter('link[rel="canonical"]')->attr('href'));
        static::assertSame('http://localhost/contact', $page->filter('meta[property="og:url"]')->attr('content'));
        static::assertCount(0, $page->filter('meta[name="robots"]'));
    }
}
