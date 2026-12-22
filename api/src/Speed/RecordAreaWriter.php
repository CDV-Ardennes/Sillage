<?php

declare(strict_types=1);

namespace App\Speed;

use App\Entity\RecordArea;
use Doctrine\ORM\EntityManagerInterface;

/** Saves an area together with the best speeds of the sessions in it, so that its rankings are never wrong (ADR 0024). */
final readonly class RecordAreaWriter
{
    public function __construct(
        private EntityManagerInterface $entityManager,
        private AreaBestUpdater $areaBests,
    ) {}

    public function save(RecordArea $area): void
    {
        // Empty for a new area.
        $saved = $this->entityManager->getUnitOfWork()->getOriginalEntityData($area);
        $isOutlineChanged = ($saved['polygon'] ?? null) !== $area->polygon;

        $this->entityManager->wrapInTransaction(function () use ($area, $isOutlineChanged): void {
            $this->entityManager->persist($area);
            $this->entityManager->flush();
            if (!$isOutlineChanged) {
                return;
            }

            // Each session takes up to 0.3 s (ADR 0023): many of them go over the 30 s of PHP.
            set_time_limit(0);
            $this->areaBests->forget($area);
            $this->areaBests->computeMissing();
        });
    }
}
