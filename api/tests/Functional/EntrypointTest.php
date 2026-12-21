<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use ApiPlatform\Test\ApiTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;

#[CoversNothing]
final class EntrypointTest extends ApiTestCase
{
    protected static ?bool $alwaysBootKernel = true;

    public function testEntrypointAnswersInJsonLd(): void
    {
        static::createClient()->request('GET', '/api');

        static::assertResponseIsSuccessful();
        static::assertResponseHeaderSame('content-type', 'application/ld+json');
        static::assertResponseHeaderSame('content-language', 'fr');
        static::assertJsonContains(['@id' => '/api', '@type' => 'Entrypoint']);
    }
}
