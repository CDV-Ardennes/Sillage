<?php

declare(strict_types=1);

namespace App\Garmin;

use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\Routing\Generator\UrlGeneratorInterface;

use function Symfony\Component\Clock\now;

/**
 * The login of a sailor at Garmin (OAuth 2.0 with PKCE), as described in its public specification:
 * https://developerportal.garmin.com/sites/default/files/OAuth2PKCE.pdf
 */
final readonly class GarminLogin
{
    private const string LOGIN_URL = 'https://connect.garmin.com/oauth2Confirm';
    private const string TOKEN_URL = 'https://connectapi.garmin.com/di-oauth2-service/oauth/token';

    /** Garmin recommends to renew a token at least 10 minutes before its end. */
    private const int EXPIRY_MARGIN = 600;

    public function __construct(
        private GarminHttp $http,
        private UrlGeneratorInterface $urlGenerator,
        #[Autowire(env: 'GARMIN_CONNECT_CLIENT_ID')]
        private string $clientId,
        #[\SensitiveParameter]
        #[Autowire(env: 'GARMIN_CONNECT_CLIENT_SECRET')]
        private string $clientSecret,
    ) {}

    public function url(string $state, #[\SensitiveParameter] string $codeVerifier): string
    {
        return self::LOGIN_URL
        . '?'
        . http_build_query([
            'response_type' => 'code',
            'client_id' => $this->clientId,
            'code_challenge' => sodium_bin2base64(
                hash('sha256', $codeVerifier, binary: true),
                \SODIUM_BASE64_VARIANT_URLSAFE_NO_PADDING,
            ),
            'code_challenge_method' => 'S256',
            'redirect_uri' => $this->redirectUri(),
            'state' => $state,
        ]);
    }

    /** @throws GarminRefusedException|GarminUnavailableException */
    public function exchangeCode(
        #[\SensitiveParameter]
        string $code,
        #[\SensitiveParameter]
        string $codeVerifier,
    ): Tokens {
        return $this->requestTokens([
            'grant_type' => 'authorization_code',
            'code' => $code,
            'code_verifier' => $codeVerifier,
            'redirect_uri' => $this->redirectUri(),
        ]);
    }

    /** @throws GarminRefusedException|GarminUnavailableException */
    public function renew(#[\SensitiveParameter] string $refreshToken): Tokens
    {
        return $this->requestTokens(['grant_type' => 'refresh_token', 'refresh_token' => $refreshToken]);
    }

    /** @param array<string, string> $parameters */
    private function requestTokens(#[\SensitiveParameter] array $parameters): Tokens
    {
        $answer = $this->http->request(
            'POST',
            self::TOKEN_URL,
            ['body' => ['client_id' => $this->clientId, 'client_secret' => $this->clientSecret, ...$parameters]],
            // Another error, such as a 401, is about our own secret: the sailor is still connected.
            static fn(int $status, Payload $answer): bool => (
                400 === $status
                && 'invalid_grant' === ($answer->string('error') ?? 'invalid_grant')
            ),
        );
        $accessToken = $answer->string('access_token');
        $refreshToken = $answer->string('refresh_token');
        $lifetime = $answer->int('expires_in');
        $refreshLifetime = $answer->int('refresh_token_expires_in');
        if (null === $accessToken || null === $refreshToken || null === $lifetime || null === $refreshLifetime) {
            throw new GarminUnavailableException('Garmin did not send the tokens.');
        }

        return new Tokens($accessToken, $refreshToken, self::expiry($lifetime), self::expiry($refreshLifetime));
    }

    private static function expiry(int $lifetime): \DateTimeImmutable
    {
        return now()->modify(\sprintf('+%d seconds', max(0, $lifetime - self::EXPIRY_MARGIN)));
    }

    private function redirectUri(): string
    {
        return $this->urlGenerator->generate('garmin_callback', referenceType: UrlGeneratorInterface::ABSOLUTE_URL);
    }
}
