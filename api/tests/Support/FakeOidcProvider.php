<?php

declare(strict_types=1);

namespace App\Tests\Support;

use Jose\Component\Core\AlgorithmManager;
use Jose\Component\Core\JWK;
use Jose\Component\KeyManagement\JWKFactory;
use Jose\Component\Signature\Algorithm\RS256;
use Jose\Component\Signature\JWSBuilder;
use Jose\Component\Signature\Serializer\CompactSerializer;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Component\HttpClient\Response\MockResponse;

use function Symfony\Component\Clock\now;

/**
 * Stands for Coupée, the SSO of the CDV Ardennes (ADR 0014, 0024). It signs its tokens with a key made for the test
 * run. In the test environment, FakeWeb gives it the HTTP requests of the API to Coupée.
 */
final class FakeOidcProvider
{
    public const string ISSUER = 'https://sso.test/realms/test';

    private const string ENDPOINT = self::ISSUER . '/protocol/openid-connect';

    private static ?JWK $key = null;

    /** The person who logs in to the admin, and the nonce of their login. */
    private string $email = '';
    private bool $isEmailVerified = true;
    private string $nonce = '';

    public function __invoke(string $method, string $url): MockResponse
    {
        return match ($url) {
            self::ISSUER . '/.well-known/openid-configuration' => self::json([
                'issuer' => self::ISSUER,
                'authorization_endpoint' => self::ENDPOINT . '/auth',
                'token_endpoint' => self::ENDPOINT . '/token',
                'userinfo_endpoint' => self::ENDPOINT . '/userinfo',
                'jwks_uri' => self::ENDPOINT . '/certs',
                'end_session_endpoint' => self::ENDPOINT . '/logout',
                'response_types_supported' => ['code'],
                'subject_types_supported' => ['public'],
                'id_token_signing_alg_values_supported' => ['RS256'],
            ]),
            self::ENDPOINT . '/certs' => self::json([
                'keys' => [self::key()->toPublic()->all()],
            ]),
            self::ENDPOINT . '/token' => self::json([
                'access_token' => self::accessToken(self::subject($this->email)),
                'token_type' => 'Bearer',
                'expires_in' => 300,
                'id_token' => self::accessToken(self::subject($this->email), [
                    'aud' => 'sillage',
                    'azp' => 'sillage',
                    'nonce' => $this->nonce,
                ]),
            ]),
            self::ENDPOINT . '/userinfo' => self::json([
                'sub' => self::subject($this->email),
                'email' => $this->email,
                'email_verified' => $this->isEmailVerified,
            ]),
            default => throw new \LogicException(\sprintf('Unexpected request: %s %s', $method, $url)),
        };
    }

    /**
     * Opens the admin without a session, then comes back from Coupée as this person. The client must keep its kernel
     * (disableReboot), which holds this fake.
     */
    public function logIn(KernelBrowser $client, string $email, bool $isEmailVerified = true): void
    {
        $client->request('GET', '/admin');
        $query = self::authorizationQuery($client);
        $this->email = $email;
        $this->isEmailVerified = $isEmailVerified;
        $this->nonce = $query['nonce'];

        $client->request('GET', '/oidc/check', ['state' => $query['state'], 'code' => 'code']);
    }

    /** @return array<array-key, string> the query of the authorization request that the last response redirects to */
    public static function authorizationQuery(KernelBrowser $client): array
    {
        $location = $client->getResponse()->headers->get('Location') ?? '';
        if (!str_starts_with($location, self::ENDPOINT . '/auth?')) {
            throw new \LogicException(\sprintf('The response redirects to "%s", not to Coupée.', $location));
        }

        $query = [];
        parse_str((string) parse_url($location, \PHP_URL_QUERY), $query);

        return array_filter($query, \is_string(...));
    }

    /**
     * The access token of a person who logged in to the mobile app.
     *
     * @param array<string, mixed> $claims added to the claims of Coupée, or replacing them
     */
    public static function accessToken(string $subject, array $claims = [], ?JWK $key = null): string
    {
        $now = now()->getTimestamp();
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

    private static function subject(string $email): string
    {
        return hash('xxh128', $email);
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
