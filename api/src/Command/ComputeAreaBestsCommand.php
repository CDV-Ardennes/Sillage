<?php

declare(strict_types=1);

namespace App\Command;

use App\Repository\RecordAreaRepository;
use App\Repository\SpeedSessionAreaBestRepository;
use App\Repository\SpeedSessionRepository;
use App\Speed\AreaBestWriter;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Attribute\Option;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Style\SymfonyStyle;
use Symfony\Component\Uid\Uuid;

/** An upload computes its own best speeds. This command is for the sessions that were there before (ADR 0023). */
#[AsCommand('app:area-bests:compute', 'Compute the missing best speeds of the sessions in the record areas')]
final readonly class ComputeAreaBestsCommand
{
    public function __construct(
        private RecordAreaRepository $areas,
        private SpeedSessionRepository $sessions,
        private SpeedSessionAreaBestRepository $areaBests,
        private AreaBestWriter $writer,
        private EntityManagerInterface $entityManager,
    ) {}

    public function __invoke(
        SymfonyStyle $io,
        #[Option('Identifier of an area whose outline changed: its best speeds are computed again')]
        ?string $area = null,
    ): int {
        if (null !== $area) {
            if (!Uuid::isValid($area) || null === $this->areas->find($area)) {
                $io->error('There is no area with this identifier.');

                return Command::FAILURE;
            }

            $this->areaBests->deleteOfArea(Uuid::fromString($area));
        }

        $ids = $this->areaBests->findIncompleteSessions();
        foreach ($io->progressIterate($ids) as $id) {
            $session = $this->sessions->find($id);
            // Deleted with its profile since the list was read.
            if (null !== $session) {
                $this->writer->write($session);
            }

            // A session has thousands of points: only one stays in memory.
            $this->entityManager->clear();
        }

        $io->success(\sprintf('%d session(s) computed.', \count($ids)));

        return Command::SUCCESS;
    }
}
