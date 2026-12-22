<?php

declare(strict_types=1);

namespace App\Garmin;

use App\Entity\GarminConnection;
use Doctrine\DBAL\LockMode;
use Doctrine\ORM\EntityManagerInterface;

use function Symfony\Component\Clock\now;

/** Gives the access token of a sailor, and renews it when needed. */
final readonly class TokenRenewer
{
    public function __construct(
        private GarminLogin $login,
        private TokenCipher $cipher,
        private EntityManagerInterface $entityManager,
    ) {}

    /**
     * Sends a request with a token that works.
     *
     * @param \Closure(string): mixed $request receives the access token
     *
     * @return bool false when Garmin refuses the refresh token too: the registration is gone
     *
     * @throws GarminUnavailableException
     */
    public function send(GarminConnection $connection, \Closure $request): bool
    {
        if ($connection->accessTokenExpiresAt > now()) {
            $token = $this->cipher->decrypt($connection->accessToken, $connection->id);
            if (self::isAccepted($request, $token)) {
                return true;
            }
        }

        $token = $this->renew($connection);

        return null !== $token && self::isAccepted($request, $token);
    }

    /**
     * Garmin gives a new refresh token each time, so two renewals at the same time would lose one: the row is locked.
     * The new tokens are saved before anything uses them. The transaction isn't the one of the entity manager, which
     * would close after an error of Garmin.
     *
     * @return string|null the access token, null when Garmin refuses the refresh token: the registration is gone
     *
     * @throws GarminUnavailableException
     */
    public function renew(GarminConnection $connection): ?string
    {
        return $this->entityManager
            ->getConnection()
            ->transactional(function () use ($connection): ?string {
                $this->entityManager->refresh($connection, LockMode::PESSIMISTIC_WRITE);
                $refreshToken = $this->cipher->decrypt($connection->refreshToken, $connection->id);
                try {
                    $tokens = $this->login->renew($refreshToken);
                } catch (GarminRefusedException) {
                    return null;
                }

                $connection->renew($this->cipher->encrypt($tokens, $connection->id));
                $this->entityManager->flush();

                return $tokens->accessToken;
            });
    }

    /** @param \Closure(string): mixed $request */
    private static function isAccepted(\Closure $request, #[\SensitiveParameter] string $token): bool
    {
        try {
            $request($token);
        } catch (GarminRefusedException) {
            return false;
        }

        return true;
    }
}
