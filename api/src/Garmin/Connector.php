<?php

declare(strict_types=1);

namespace App\Garmin;

use App\Entity\GarminConnection;
use App\Entity\User;
use Doctrine\DBAL\Exception\UniqueConstraintViolationException;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;
use Symfony\Component\Uid\UuidV7;

use function Symfony\Component\Clock\now;

/** Connects a sailor to their Garmin account (ADR 0028). */
final readonly class Connector
{
    public function __construct(
        private GarminLogin $login,
        private GarminUser $garminUser,
        private LoginStates $states,
        private TokenCipher $cipher,
        private EntityManagerInterface $entityManager,
    ) {}

    /** The page of Garmin where the sailor logs in. */
    public function start(User $user): string
    {
        $this->refuseSecond($user);
        [$state, $login] = $this->states->start($user);

        return $this->login->url($state, $login->codeVerifier);
    }

    /**
     * The app sends the code that Garmin gave to the browser. Only the sailor who started the login can finish it.
     *
     * @throws GarminUnavailableException
     */
    public function finish(User $user, #[\SensitiveParameter] string $code, string $state): GarminConnection
    {
        $login = $this->states->take($state, $user) ?? throw new BadRequestHttpException(
            'This login is unknown, already used or too old.',
        );
        $this->refuseSecond($user);

        try {
            $connection = $this->connect($user, $this->login->exchangeCode($code, $login->codeVerifier));
        } catch (GarminRefusedException $exception) {
            throw new BadRequestHttpException('Garmin refuses this login.', $exception);
        }

        try {
            $this->entityManager->persist($connection);
            $this->entityManager->flush();
        } catch (UniqueConstraintViolationException $exception) {
            throw new ConflictHttpException('This Garmin account is already connected.', $exception);
        }

        return $connection;
    }

    /** @throws GarminRefusedException|GarminUnavailableException */
    private function connect(User $user, #[\SensitiveParameter] Tokens $tokens): GarminConnection
    {
        $id = new UuidV7();
        $encrypted = $this->cipher->encrypt($tokens, $id);

        return new GarminConnection(
            $id,
            $user,
            $this->garminUser->id($tokens->accessToken),
            $encrypted->accessToken,
            $encrypted->refreshToken,
            $encrypted->accessTokenExpiresAt,
            $encrypted->refreshTokenExpiresAt,
            $this->garminUser->sharesActivities($tokens->accessToken),
            now(),
        );
    }

    private function refuseSecond(User $user): void
    {
        if (0 < $this->entityManager->getRepository(GarminConnection::class)->count(['user' => $user])) {
            throw new ConflictHttpException('This sailor is already connected to Garmin.');
        }
    }
}
