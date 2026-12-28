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
    private const string APP_URL = 'https://play.google.com/store/apps/details?id=fr.cdvardennes.sillage';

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
        static::assertPageTitleSame("Sillage\u{a0}: mesurez votre vitesse à la voile");
    }

    public function testItLoadsNothingFromAnotherSite(): void
    {
        static::assertLoadsNothingFromAnotherSite($this->page);
    }

    public function testItHasTheSectionsInOrder(): void
    {
        static::assertSame(
            [
                'Fonctionnalités',
                'Tarifs',
                'Votre club, votre plan d’eau',
                'Installer l’application',
            ],
            $this->page->filter('h2')->extract(['_text']),
        );
    }

    public function testTheMainActionLeadsToGooglePlay(): void
    {
        $link = \sprintf('a[href="%s"]', self::APP_URL);

        static::assertSame('Installer l’application', $this->page->filter('.intro ' . $link)->text());
        static::assertSame(
            'Disponible sur Google Play',
            $this->page->filter('#installer ' . $link . ' img')->attr('alt'),
        );
    }

    public function testTheAppStoreIsPlannedWithoutLink(): void
    {
        static::assertSame('Prévu App Store', $this->page->filter('#installer li')->last()->text());
        static::assertCount(1, $this->page->filter('#installer a'));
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
