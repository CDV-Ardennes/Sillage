<?php

declare(strict_types=1);

namespace App\Command;

use App\Course\CourseTimeUpdater;
use App\Repository\CourseRepository;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Attribute\Option;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Style\SymfonyStyle;
use Symfony\Component\Uid\Uuid;

/**
 * An upload computes its own times, and the admin those of the course that it saves. This command is for the sessions
 * that both missed, and for those that were there before a course added by a migration (ADR 0025).
 */
#[AsCommand('app:course-times:compute', 'Compute the missing times of the sessions on the courses')]
final readonly class ComputeCourseTimesCommand
{
    public function __construct(
        private CourseRepository $courses,
        private CourseTimeUpdater $courseTimes,
    ) {}

    public function __invoke(
        SymfonyStyle $io,
        #[Option('Identifier of a course whose lines changed: its times are computed again')]
        ?string $course = null,
    ): int {
        if (null !== $course) {
            $changed = Uuid::isValid($course) ? $this->courses->find($course) : null;
            if (null === $changed) {
                $io->error('There is no course with this identifier.');

                return Command::FAILURE;
            }

            $this->courseTimes->forget($changed);
        }

        $count = $this->courseTimes->computeMissing($io->progressIterate(...));
        $io->success(\sprintf('%d session(s) computed.', $count));

        return Command::SUCCESS;
    }
}
