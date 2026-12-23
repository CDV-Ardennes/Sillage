<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Contact\ContactSubject;
use App\Contact\ContactType;
use App\Controller\ContactController;
use App\Tests\Support\ContactTestCase;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\DataProvider;

#[CoversClass(ContactController::class)]
#[CoversClass(ContactSubject::class)]
#[CoversClass(ContactType::class)]
final class ContactFormTest extends ContactTestCase
{
    public function testItIsReadableWithoutLoginNorCookie(): void
    {
        $page = $this->client->request('GET', '/contact');

        static::assertResponseStatusCodeSame(200);
        static::assertResponseNotHasHeader('Set-Cookie');
        static::assertSelectorTextSame('h1', 'Contacter le CDV Voile Ardennes');
        static::assertSelectorExists('main a[href="mailto:contact@cdv-ardennes.fr"]');
        static::assertSelectorExists('main a[href="tel:+33310931168"]');
        static::assertCount(0, $page->filter('input[type="radio"]:checked, input[checked]'));
    }

    public function testOnlyHCaptchaIsLoadedFromAnotherSite(): void
    {
        $page = $this->client->request('GET', '/contact');

        static::assertSame(['https://js.hcaptcha.com/1/api.js?hl=fr'], $page->filter('script')->extract(['src']));
        static::assertSelectorExists('a[href="https://www.hcaptcha.com/privacy"]');
        static::assertSelectorExists('a[href="https://www.hcaptcha.com/terms"]');
        static::assertStringContainsString(
            'script-src https://hcaptcha.com https://*.hcaptcha.com;',
            (string) $this->client->getResponse()->headers->get('Content-Security-Policy'),
        );
    }

    #[DataProvider('subjects')]
    public function testTheAddressSelectsTheSubject(string $subject): void
    {
        $page = $this->client->request('GET', '/contact?sujet=' . $subject);

        static::assertSame([$subject], $page->filter('input[checked]')->extract(['value']));
    }

    /** @return iterable<string, array{string}> */
    public static function subjects(): iterable
    {
        foreach (ContactSubject::cases() as $subject) {
            yield $subject->value => [$subject->value];
        }
    }

    public function testAnUnknownSubjectIsIgnored(): void
    {
        $page = $this->client->request('GET', '/contact?sujet=inconnu');

        static::assertResponseStatusCodeSame(200);
        static::assertCount(0, $page->filter('input[checked]'));
    }
}
