<?php

declare(strict_types=1);

namespace App\Garmin;

/** The tokens of a sailor at Garmin, encrypted or not. */
final readonly class Tokens
{
    public function __construct(
        #[\SensitiveParameter]
        public string $accessToken,
        #[\SensitiveParameter]
        public string $refreshToken,
        public \DateTimeImmutable $accessTokenExpiresAt,
        public \DateTimeImmutable $refreshTokenExpiresAt,
    ) {}
}
