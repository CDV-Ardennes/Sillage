<?php

declare(strict_types=1);

namespace App\State;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProviderInterface;
use App\ApiResource\CourseRanking;
use App\Entity\BoatType;
use App\Repository\CourseRankingRepository;
use App\Repository\CourseRepository;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/** @implements ProviderInterface<CourseRanking> */
final readonly class CourseRankingProvider implements ProviderInterface
{
    public function __construct(
        private CurrentUser $currentUser,
        private CourseRepository $courses,
        private CourseRankingRepository $rankings,
    ) {}

    #[\Override]
    public function provide(Operation $operation, array $uriVariables = [], array $context = []): CourseRanking
    {
        // The parameters are validated before the provider runs.
        $parameters = $operation->getParameters();
        /** @var string $courseId */
        $courseId = $parameters?->get('course')?->getValue();
        /** @var string $boatType */
        $boatType = $parameters?->get('boatType')?->getValue();
        $course = $this->courses->find($courseId) ?? throw new NotFoundHttpException('Not Found');

        return $this->rankings->read($course->id, BoatType::from($boatType), $this->currentUser->get()->id);
    }
}
