<?php

declare(strict_types=1);

namespace App\Garmin;

use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\Uid\Uuid;

/**
 * Encrypts the tokens of Garmin before they go to the database (XChaCha20-Poly1305). A token is tied to its connection:
 * it can't be read from another row.
 */
final readonly class TokenCipher
{
    public function __construct(
        /** 32 bytes, in hexadecimal. */
        #[\SensitiveParameter]
        #[Autowire(env: 'GARMIN_TOKEN_KEY')]
        private string $key,
    ) {}

    public function encrypt(#[\SensitiveParameter] Tokens $tokens, Uuid $connectionId): Tokens
    {
        return new Tokens(
            $this->encryptToken($tokens->accessToken, $connectionId),
            $this->encryptToken($tokens->refreshToken, $connectionId),
            $tokens->accessTokenExpiresAt,
            $tokens->refreshTokenExpiresAt,
        );
    }

    public function decrypt(string $encrypted, Uuid $connectionId): string
    {
        $bytes = base64_decode($encrypted, strict: true);
        $nonce = substr((string) $bytes, offset: 0, length: \SODIUM_CRYPTO_AEAD_XCHACHA20POLY1305_IETF_NPUBBYTES);
        $token = \SODIUM_CRYPTO_AEAD_XCHACHA20POLY1305_IETF_NPUBBYTES === \strlen($nonce)
            ? sodium_crypto_aead_xchacha20poly1305_ietf_decrypt(
                substr((string) $bytes, \SODIUM_CRYPTO_AEAD_XCHACHA20POLY1305_IETF_NPUBBYTES),
                $connectionId->toBinary(),
                $nonce,
                $this->binaryKey(),
            )
            : false;

        return false === $token
            ? throw new \RuntimeException('A token of Garmin cannot be decrypted. GARMIN_TOKEN_KEY may have changed.')
            : $token;
    }

    private function encryptToken(#[\SensitiveParameter] string $token, Uuid $connectionId): string
    {
        $nonce = random_bytes(\SODIUM_CRYPTO_AEAD_XCHACHA20POLY1305_IETF_NPUBBYTES);

        return base64_encode(
            $nonce
                . sodium_crypto_aead_xchacha20poly1305_ietf_encrypt(
                    $token,
                    $connectionId->toBinary(),
                    $nonce,
                    $this->binaryKey(),
                ),
        );
    }

    private function binaryKey(): string
    {
        if (1 !== preg_match('/^[0-9a-f]{64}$/iD', $this->key)) {
            throw new \LogicException('GARMIN_TOKEN_KEY must be 32 bytes in hexadecimal.');
        }

        return sodium_hex2bin($this->key);
    }
}
