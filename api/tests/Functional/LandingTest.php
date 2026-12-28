<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Controller\LandingController;
use App\Tests\Support\PublicPageTestCase;
use PHPUnit\Framework\Attributes\CoversClass;
use Symfony\Component\DomCrawler\Crawler;

#[CoversClass(LandingController::class)]
final class LandingTest extends PublicPageTestCase
{
    private const string APP_URL = 'https://github.com/CDV-Ardennes/Sillage/releases/download/preview/sillage.apk';

    private Crawler $page;

    #[\Override]
    protected function setUp(): void
    {
        $this->page = static::createClient()->request('GET', '/');
    }

    public function testItIsReadableWithoutLoginNorCookie(): void
    {
        static::assertResponseStatusCodeSame(200);
        static::assertResponseNotHasHeader('Set-Cookie');
        static::assertSame('fr', $this->page->filter('html')->attr('lang'));
        static::assertCount(1, $this->page->filter('h1'));
        static::assertPageTitleSame("Sillage\u{a0}: votre vitesse sur l’eau");
    }

    public function testItLoadsNothingFromAnotherSite(): void
    {
        static::assertLoadsNothingFromAnotherSite($this->page);
    }

    public function testItHasTheSectionsInOrder(): void
    {
        static::assertSame(
            [
                'Ce que fait Sillage',
                'Tarifs',
                'Votre club, votre plan d’eau',
                'Installer l’application',
            ],
            $this->page->filter('h2')->extract(['_text']),
        );
    }

    public function testTheMainActionLeadsToTheDownload(): void
    {
        static::assertSame('Installer l’application', $this->page->filter('.intro a[href="#installer"]')->text());
        static::assertSame(
            'Installer la version en avant-première',
            $this->page->filter(\sprintf('#installer a[href="%s"]', self::APP_URL))->text(),
        );
        static::assertCount(3, $this->page->filter('#installer ol li'));
    }

    public function testTheMainTextHasNoTechnicalWord(): void
    {
        static::assertDoesNotMatchRegularExpression('/\b(apk|build|github)\b/i', $this->page->filter('main')->text());
    }

    public function testTheFirstThingInThePricesIsThatSillageIsFree(): void
    {
        static::assertSame(
            'Gratuit pour les voileux et pour les clubs de la FFVoile.',
            $this->page->filter('section[aria-labelledby="tarifs"] p')->first()->text(),
        );
    }

    /** ContactFormTest checks that each address selects its subject. */
    public function testItLinksToTheContactFormWithTheRightSubject(): void
    {
        $links = $this->page->filter('main a[href^="/contact"]');

        static::assertSame(
            ['Contactez-nous.', 'Inscrire mon club', 'Proposer une zone ou un parcours'],
            $links->extract(['_text']),
        );
        static::assertSame(
            ['/contact?sujet=federation', '/contact?sujet=club', '/contact?sujet=zone'],
            $links->extract(['href']),
        );
    }

    public function testAnotherSiteCanShowAnExtract(): void
    {
        static::assertSame(
            'http://localhost/sillage-og.png',
            $this->page->filter('meta[property="og:image"]')->attr('content'),
        );
        static::assertFileExists(\dirname(__DIR__, levels: 2) . '/public/sillage-og.png');
        foreach (['meta[name="description"]', 'meta[property="og:title"]', 'meta[property="og:description"]'] as $tag) {
            static::assertNotEmpty($this->page->filter($tag)->attr('content'));
        }
    }
}
