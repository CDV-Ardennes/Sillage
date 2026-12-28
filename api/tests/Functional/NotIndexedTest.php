<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Controller\ContactController;
use App\Site\ApiNotIndexedListener;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

/** What stays out of the search engines (ADR 0030). SearchEngineTest checks that the pages of the sitemap don't. */
#[CoversClass(ApiNotIndexedListener::class)]
#[CoversClass(ContactController::class)]
final class NotIndexedTest extends WebTestCase
{
    /** @return iterable<string, array{string, int}> */
    public static function notIndexed(): iterable
    {
        yield 'entrypoint' => ['/api', 200];
        yield 'documentation' => ['/api/docs', 200];
        yield 'resource without token' => ['/api/me', 401];
        yield 'confirmation of the contact form' => ['/contact/merci', 200];
    }

    #[DataProvider('notIndexed')]
    public function testItIsNotIndexed(string $path, int $status): void
    {
        static::createClient()->request('GET', $path, server: ['HTTP_ACCEPT' => 'text/html']);

        static::assertResponseStatusCodeSame($status);
        static::assertResponseHeaderSame('X-Robots-Tag', 'noindex');
    }
}
