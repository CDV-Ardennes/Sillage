<?php

declare(strict_types=1);

namespace App\Tests\Support;

use Symfony\Component\HttpClient\Response\MockResponse;

/** Answers to every HTTP request of the API in the test environment (config/packages/http_client.yaml). */
final readonly class FakeWeb
{
    public function __construct(
        private FakeOidcProvider $coupee,
    ) {}

    /** @param array<string, mixed> $options */
    public function __invoke(string $method, string $url, array $options): MockResponse
    {
        return str_ends_with((string) parse_url($url, \PHP_URL_HOST), '.garmin.com')
            ? FakeGarmin::answer($method, $url, $options)
            : ($this->coupee)($method, $url);
    }
}
