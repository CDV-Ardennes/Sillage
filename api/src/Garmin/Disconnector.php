<?php

declare(strict_types=1);

namespace App\Garmin;

use App\Entity\GarminConnection;
use App\Entity\User;
use App\Repository\GarminActivityRepository;
use App\Repository\GarminConnectionRepository;
use Doctrine\ORM\EntityManagerInterface;

/** Ends the connection of a sailor to Garmin (ADR 0028). When Garmin doesn't answer, nothing is deleted. */
final readonly class Disconnector
{
    public function __construct(
        private GarminUser $garminUser,
        private TokenRenewer $renewer,
        private GarminConnectionRepository $connections,
        private GarminActivityRepository $activities,
        private EntityManagerInterface $entityManager,
    ) {}

    /**
     * Removes the registration at Garmin, then the tokens and the activities that aren't imported. Nothing happens
     * without a connection.
     *
     * @throws GarminUnavailableException
     */
    public function disconnect(User $user): void
    {
        $connection = $this->connections->findOneByUser($user);
        if (null !== $connection) {
            // A refusal means that the registration is already gone.
            $this->renewer->send($connection, $this->garminUser->deleteRegistration(...));
            $this->forget($connection);
        }
    }

    /**
     * Garmin says that the sailor has disconnected. It can say it late, once they are connected again: the current
     * tokens tell.
     *
     * @throws GarminUnavailableException
     */
    public function confirm(GarminConnection $connection): void
    {
        if (!$this->renewer->send($connection, $this->garminUser->id(...))) {
            $this->forget($connection);
        }
    }

    /**
     * Renews the tokens, or forgets the connection when Garmin refuses them.
     *
     * @throws GarminUnavailableException
     */
    public function keepAlive(GarminConnection $connection): void
    {
        if (null === $this->renewer->renew($connection)) {
            $this->forget($connection);
        }
    }

    private function forget(GarminConnection $connection): void
    {
        $this->entityManager->wrapInTransaction(function () use ($connection): void {
            $this->activities->deleteOf($connection->user);
            $this->entityManager->remove($connection);
        });
    }
}
