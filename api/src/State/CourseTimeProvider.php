<?php

declare(strict_types=1);

namespace App\State;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProviderInterface;
use App\ApiResource\CourseTimeListItem;
use App\Repository\SpeedSessionCourseTimeRepository;

/** @implements ProviderInterface<CourseTimeListItem> */
final readonly class CourseTimeProvider implements ProviderInterface
{
    public function __construct(
        private CurrentUser $currentUser,
        private SpeedSessionCourseTimeRepository $courseTimes,
    ) {}

    /** @return list<CourseTimeListItem> */
    #[\Override]
    public function provide(Operation $operation, array $uriVariables = [], array $context = []): array
    {
        return $this->courseTimes->findOfSailor($this->currentUser->get()->id);
    }
}
