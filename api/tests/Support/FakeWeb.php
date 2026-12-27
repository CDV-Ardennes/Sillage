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
        $host = (string) parse_url($url, \PHP_URL_HOST);

        return match (true) {
            'hcaptcha.com' === $host => FakeHCaptcha::answer($options),
            str_ends_with($host, '.garmin.com') => FakeGarmin::answer($method, $url, $options),
            'exp.host' === $host => FakeExpo::answer($method, $url, $options),
            default => ($this->coupee)($method, $url),
        };
    }
}
