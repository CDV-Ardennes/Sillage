<?php

declare(strict_types=1);

namespace App\Tests\Support;

use Jose\Component\Core\AlgorithmManager;
use Jose\Component\Core\JWK;
use Jose\Component\KeyManagement\JWKFactory;
use Jose\Component\Signature\Algorithm\RS256;
use Jose\Component\Signature\JWSBuilder;
use Jose\Component\Signature\Serializer\CompactSerializer;
use Symfony\Component\HttpClient\Response\MockResponse;

/**
 * Stands for Coupée, the SSO of the CDV Ardennes (ADR 0014). It signs its access tokens with a key made for the test
 * run. In the test environment, it answers to every HTTP request of the API (config/packages/http_client.yaml).
 */
final class FakeOidcProvider
{
    public const string ISSUER = 'https://sso.test/realms/test';

    private static ?JWK $key = null;

    public function __invoke(string $method, string $url): MockResponse
    {
        return match ($url) {
            self::ISSUER . '/.well-known/openid-configuration' => self::json([
                'issuer' => self::ISSUER,
                'jwks_uri' => self::ISSUER . '/protocol/openid-connect/certs',
            ]),
            self::ISSUER . '/protocol/openid-connect/certs' => self::json([
                'keys' => [self::key()->toPublic()->all()],
            ]),
            default => throw new \LogicException(\sprintf('Unexpected request: %s %s', $method, $url)),
        };
    }

    /**
     * The access token of a person who logged in to the mobile app.
     *
     * @param array<string, mixed> $claims added to the claims of Coupée, or replacing them
     */
    public static function accessToken(string $subject, array $claims = [], ?JWK $key = null): string
    {
        $now = time();
        $payload = json_encode(
            [
                'iss' => self::ISSUER,
                'aud' => ['sillage', 'account'],
                'azp' => 'sillage-app',
                'typ' => 'Bearer',
                'sub' => $subject,
                'iat' => $now,
                'exp' => $now + 300,
                'email' => 'camille@example.com',
                'name' => 'Camille Martin',
                ...$claims,
            ],
            \JSON_THROW_ON_ERROR,
        );

        $jws = new JWSBuilder(new AlgorithmManager([new RS256()]))
            ->withPayload($payload)
            ->addSignature($key ?? self::key(), ['alg' => 'RS256', 'typ' => 'JWT', 'kid' => 'test'])
            ->build();

        return new CompactSerializer()->serialize($jws, 0);
    }

    public static function newKey(): JWK
    {
        return new JWKFactory()->rsa(2048, ['alg' => 'RS256', 'use' => 'sig', 'kid' => 'test']);
    }

    private static function key(): JWK
    {
        return self::$key ??= self::newKey();
    }

    /** @param array<string, mixed> $data */
    private static function json(array $data): MockResponse
    {
        return new MockResponse(json_encode($data, \JSON_THROW_ON_ERROR), [
            'response_headers' => ['Content-Type: application/json'],
        ]);
    }
}
