<?php

declare(strict_types=1);

namespace App\Tests\Support;

use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\DomCrawler\Crawler;

/** A public page does what the privacy policy says (ADR 0030). */
abstract class PublicPageTestCase extends WebTestCase
{
    protected static function assertLoadsNothingFromAnotherSite(Crawler $page): void
    {
        // The browser doesn't run JSON-LD: it is data for the search engines.
        static::assertCount(0, $page->filter('script:not([type="application/ld+json"]), iframe, style, [style]'));
        $resources = $page->filter('link:not([rel="canonical"]), [src]')->each(
            static fn(Crawler $element): string => (string) ($element->attr('src') ?? $element->attr('href')),
        );
        static::assertNotEmpty($resources);
        foreach ($resources as $resource) {
            static::assertMatchesRegularExpression('#^/[^/]#', $resource);
        }
        static::assertResponseHeaderSame(
            'Content-Security-Policy',
            "default-src 'none'; style-src 'self'; font-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
        );
    }
}
