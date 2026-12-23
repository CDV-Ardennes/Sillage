<?php

declare(strict_types=1);

namespace App\Tests\Support;

use Symfony\Component\HttpClient\Response\MockResponse;

/** Stands for hCaptcha (ADR 0030), with its test keys. Its state is static, as for FakeGarmin. */
final class FakeHCaptcha
{
    /** The answer that the widget gives with the test keys. */
    public const string VALID_ANSWER = '10000000-aaaa-bbbb-cccc-000000000001';

    public static bool $isAvailable = true;
    public static int $requests = 0;

    public static function reset(): void
    {
        self::$isAvailable = true;
        self::$requests = 0;
    }

    /** @param array<string, mixed> $options */
    public static function answer(array $options): MockResponse
    {
        ++self::$requests;
        if (!self::$isAvailable) {
            return new MockResponse(info: ['error' => 'Connection refused']);
        }

        $isValid =
            \is_string($options['body'] ?? null)
            && str_contains($options['body'], \sprintf('response=%s&', self::VALID_ANSWER));

        return new MockResponse(json_encode(['success' => $isValid], \JSON_THROW_ON_ERROR));
    }
}
