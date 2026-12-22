<?php

declare(strict_types=1);

namespace App\State;

use App\Course\CourseTimeWriter;
use App\Entity\SpeedSession;
use App\Repository\GarminActivityRepository;
use App\Speed\AreaBestWriter;
use Doctrine\DBAL\Exception\UniqueConstraintViolationException;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

/**
 * Saves a new session with its best speeds in each record area (ADR 0023) and its time on each course (ADR 0025), or
 * nothing. The activity of Garmin that the session comes from is deleted (ADR 0028).
 */
final readonly class SpeedSessionWriter
{
    public function __construct(
        private EntityManagerInterface $entityManager,
        private AreaBestWriter $areaBests,
        private CourseTimeWriter $courseTimes,
        private GarminActivityRepository $garminActivities,
    ) {}

    public function save(SpeedSession $session): void
    {
        try {
            $this->entityManager->wrapInTransaction(function () use ($session): void {
                $this->entityManager->persist($session);
                $this->entityManager->flush();
                $this->areaBests->write($session);
                $this->courseTimes->write($session);
                $this->garminActivities->deleteImported($session->id);
            });
        } catch (UniqueConstraintViolationException $exception) {
            // Two requests at the same time. The phone sends the session again later, and finds it.
            throw new ConflictHttpException('This session is being saved.', $exception);
        }
    }
}
