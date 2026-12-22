<?php

declare(strict_types=1);

namespace App\Garmin;

use Symfony\Component\Uid\Uuid;

/** A login at Garmin that the sailor hasn't finished yet. */
final readonly class Login
{
    public function __construct(
        public Uuid $userId,
        /** The secret of PKCE. It never leaves the API, so the code of Garmin is useless elsewhere. */
        #[\SensitiveParameter]
        public string $codeVerifier,
        public \DateTimeImmutable $expiresAt,
    ) {}
}
