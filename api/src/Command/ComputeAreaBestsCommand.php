<?php

declare(strict_types=1);

namespace App\Command;

use App\Repository\RecordAreaRepository;
use App\Speed\AreaBestUpdater;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Attribute\Option;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Style\SymfonyStyle;
use Symfony\Component\Uid\Uuid;

/**
 * An upload computes its own best speeds, and the admin those of the area that it saves (ADR 0024). This command is for
 * the sessions that both missed (ADR 0023).
 */
#[AsCommand('app:area-bests:compute', 'Compute the missing best speeds of the sessions in the record areas')]
final readonly class ComputeAreaBestsCommand
{
    public function __construct(
        private RecordAreaRepository $areas,
        private AreaBestUpdater $areaBests,
    ) {}

    public function __invoke(
        SymfonyStyle $io,
        #[Option('Identifier of an area whose outline changed: its best speeds are computed again')]
        ?string $area = null,
    ): int {
        if (null !== $area) {
            $recordArea = Uuid::isValid($area) ? $this->areas->find($area) : null;
            if (null === $recordArea) {
                $io->error('There is no area with this identifier.');

                return Command::FAILURE;
            }

            $this->areaBests->forget($recordArea);
        }

        $count = $this->areaBests->computeMissing($io->progressIterate(...));
        $io->success(\sprintf('%d session(s) computed.', $count));

        return Command::SUCCESS;
    }
}
