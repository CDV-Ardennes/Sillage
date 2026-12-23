<?php

declare(strict_types=1);

namespace App\Tests\Support;

use Symfony\Component\HttpClient\Exception\TransportException;
use Symfony\Component\HttpClient\Response\MockResponse;

/**
 * Stands for Garmin (ADR 0028), with one account. Its state is static, because a test starts a kernel for each request.
 * A new refresh token replaces the former one, as at Garmin.
 */
final class FakeGarmin
{
    public const string CODE = 'garmin-code';
    public const string USER_ID = 'd3315b1072421d0dd7c8f6b8e1de4df8';

    /** The values of .env.test. */
    private const string CLIENT = 'client_id=test-client&client_secret=test-client-secret&';

    /** The user of Garmin that the next login connects. */
    public static string $userId = self::USER_ID;
    public static bool $isAvailable = true;
    /** False: the sailor has disconnected Sillage at Garmin, or their registration was removed. */
    public static bool $isRegistered = false;

    /** The answer to a token that doesn't work. */
    public static int $refusalStatus = 401;

    /** @var list<string> */
    public static array $permissions = ['ACTIVITY_EXPORT', 'HEALTH_EXPORT'];

    /** @var list<string> the method and the path of each request, even when Garmin doesn't answer */
    public static array $requests = [];

    /** Grows with each pair of tokens. Only the last pair works. */
    private static int $pair = 0;
    private static bool $isAccessTokenRevoked = false;

    public static function reset(): void
    {
        self::$userId = self::USER_ID;
        self::$isAvailable = true;
        self::$isRegistered = false;
        self::$refusalStatus = 401;
        self::$permissions = ['ACTIVITY_EXPORT', 'HEALTH_EXPORT'];
        self::$requests = [];
        self::$pair = 0;
        self::$isAccessTokenRevoked = false;
    }

    /** The access token stops working before its end. The refresh token still works. */
    public static function revokeAccessToken(): void
    {
        self::$isAccessTokenRevoked = true;
    }

    /** @param array<string, mixed> $options */
    public static function answer(string $method, string $url, array $options): MockResponse
    {
        self::$requests[] = $method . ' ' . (string) parse_url($url, \PHP_URL_PATH);
        if (!self::$isAvailable) {
            throw new TransportException('Garmin is down.');
        }

        return match ($method . ' ' . $url) {
            'POST https://connectapi.garmin.com/di-oauth2-service/oauth/token' => self::tokens($options),
            'GET https://apis.garmin.com/wellness-api/rest/user/id' => self::ifLoggedIn($options, [
                'userId' => self::$userId,
            ]),
            'GET https://apis.garmin.com/wellness-api/rest/user/permissions' => self::ifLoggedIn(
                $options,
                self::$permissions,
            ),
            'DELETE https://apis.garmin.com/wellness-api/rest/user/registration' => self::unregister($options),
            default => throw new \LogicException(\sprintf('Unexpected request: %s %s', $method, $url)),
        };
    }

    /** @param array<string, mixed> $options */
    private static function tokens(array $options): MockResponse
    {
        /** @var string $body */
        $body = $options['body'];
        $isLogin =
            str_contains($body, '&grant_type=authorization_code&code=' . self::CODE . '&code_verifier=')
            && str_ends_with($body, '&redirect_uri=' . urlencode('http://localhost/garmin/callback'));
        $isRenewal = str_ends_with($body, '&grant_type=refresh_token&refresh_token=refresh-' . self::$pair);
        if (!str_starts_with($body, self::CLIENT)) {
            return self::json(['error' => 'invalid_client'], 401);
        }

        if (!$isLogin && (!$isRenewal || !self::$isRegistered)) {
            return self::json(['error' => 'invalid_grant'], 400);
        }

        ++self::$pair;
        self::$isRegistered = true;
        self::$isAccessTokenRevoked = false;

        return self::json([
            'access_token' => 'access-' . self::$pair,
            'expires_in' => 86_400,
            'token_type' => 'bearer',
            'refresh_token' => 'refresh-' . self::$pair,
            'refresh_token_expires_in' => 7_775_998,
        ]);
    }

    /** @param array<string, mixed> $options */
    private static function unregister(array $options): MockResponse
    {
        $response = self::ifLoggedIn($options, []);
        if (200 === $response->getInfo('http_code')) {
            self::$isRegistered = false;
        }

        return $response;
    }

    /**
     * @param array<string, mixed>     $options
     * @param array<array-key, string> $answer
     */
    private static function ifLoggedIn(array $options, array $answer): MockResponse
    {
        /** @var list<string> $headers */
        $headers = $options['headers'];
        $hasToken = \in_array('Authorization: Bearer access-' . self::$pair, $headers, strict: true);

        return (
            $hasToken && self::$isRegistered && !self::$isAccessTokenRevoked
                ? self::json($answer)
                : self::json(['errorMessage' => 'Unauthorized'], self::$refusalStatus)
        );
    }

    /** @param array<array-key, mixed> $data */
    private static function json(array $data, int $status = 200): MockResponse
    {
        return new MockResponse(json_encode($data, \JSON_THROW_ON_ERROR), [
            'http_code' => $status,
            'response_headers' => ['Content-Type: application/json'],
        ]);
    }
}
