<?php

declare(strict_types=1);

namespace App\Speed;

use App\Entity\RecordArea;
use App\Repository\SpeedSessionAreaBestRepository;
use App\Repository\SpeedSessionRepository;
use Doctrine\ORM\EntityManagerInterface;

/** Computes the best speeds of the sessions that were there before an area or its outline (ADR 0023). */
final readonly class AreaBestUpdater
{
    public function __construct(
        private SpeedSessionRepository $sessions,
        private SpeedSessionAreaBestRepository $areaBests,
        private AreaBestWriter $writer,
        private EntityManagerInterface $entityManager,
    ) {}

    /** Forgets the best speeds in an area. computeMissing() then computes them again. */
    public function forget(RecordArea $area): void
    {
        $this->areaBests->deleteOfArea($area->id);
    }

    /**
     * @param callable(list<string>): iterable<string>|null $progress wraps the identifiers of the sessions
     *
     * @return int the number of sessions
     */
    public function computeMissing(?callable $progress = null): int
    {
        $ids = $this->areaBests->findIncompleteSessions();
        foreach (null === $progress ? $ids : $progress($ids) as $id) {
            $session = $this->sessions->find($id);
            // Deleted with its profile since the list was read.
            if (null === $session) {
                continue;
            }

            $this->writer->write($session);
            // A session has thousands of points: only one stays in memory.
            $this->entityManager->detach($session);
        }

        return \count($ids);
    }
}
