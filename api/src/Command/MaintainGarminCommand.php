<?php

declare(strict_types=1);

namespace App\Command;

use App\Garmin\Disconnector;
use App\Garmin\GarminUnavailableException;
use App\Garmin\NotificationHandler;
use App\Repository\GarminActivityRepository;
use App\Repository\GarminConnectionRepository;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Style\SymfonyStyle;

use function Symfony\Component\Clock\now;

/** Runs each night in production (ADR 0028). It can run again at any time. */
#[AsCommand('app:garmin:maintain', 'Renew the tokens of Garmin and delete the old activities')]
final readonly class MaintainGarminCommand
{
    /** A refresh token lasts 90 days: Garmin can be unavailable for weeks before a sailor is disconnected. */
    private const string RENEWAL_MARGIN = '30 days';

    public function __construct(
        private GarminConnectionRepository $connections,
        private GarminActivityRepository $activities,
        private Disconnector $disconnector,
    ) {}

    public function __invoke(SymfonyStyle $io): int
    {
        $deleted = $this->activities->deleteStartedBefore(now()->modify('-' . NotificationHandler::ACTIVITY_LIFETIME));
        $io->writeln(\sprintf('Old activities deleted: %d', $deleted));

        $failures = 0;
        $connections = $this->connections->findExpiringBefore(now()->modify('+' . self::RENEWAL_MARGIN));
        foreach ($connections as $connection) {
            try {
                $this->disconnector->keepAlive($connection);
            } catch (GarminUnavailableException $exception) {
                ++$failures;
                $io->warning(\sprintf('%s: %s', $connection->id->toRfc4122(), $exception->getMessage()));
            }
        }

        $io->writeln(\sprintf('Connections renewed: %d of %d', \count($connections) - $failures, \count($connections)));

        return 0 === $failures ? Command::SUCCESS : Command::FAILURE;
    }
}
