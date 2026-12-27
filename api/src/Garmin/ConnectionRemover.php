<?php

declare(strict_types=1);

namespace App\Garmin;

use App\Entity\GarminConnection;
use App\Repository\GarminActivityRepository;
use App\Repository\PushDeviceRepository;
use Doctrine\ORM\EntityManagerInterface;

/** Deletes a connection from the database, with all that only exists for it. Garmin must already know. */
final readonly class ConnectionRemover
{
    public function __construct(
        private GarminActivityRepository $activities,
        private PushDeviceRepository $pushDevices,
        private EntityManagerInterface $entityManager,
    ) {}

    public function remove(GarminConnection $connection): void
    {
        $this->entityManager->wrapInTransaction(function () use ($connection): void {
            $this->activities->deleteOf($connection->user);
            $this->pushDevices->deleteOf($connection->user);
            $this->entityManager->remove($connection);
        });
    }
}
