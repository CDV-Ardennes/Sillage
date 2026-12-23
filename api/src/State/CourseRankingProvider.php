<?php

declare(strict_types=1);

namespace App\State;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ParameterNotFound;
use ApiPlatform\State\ProviderInterface;
use App\ApiResource\CourseRanking;
use App\Entity\BoatType;
use App\Repository\ClubRepository;
use App\Repository\CourseRankingRepository;
use App\Repository\CourseRepository;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\Uid\Uuid;

/** @implements ProviderInterface<CourseRanking> */
final readonly class CourseRankingProvider implements ProviderInterface
{
    public function __construct(
        private CurrentUser $currentUser,
        private CourseRepository $courses,
        private ClubRepository $clubs,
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

        /** @var string|ParameterNotFound|null $club */
        $club = $parameters?->get('club')?->getValue();
        $clubId = \is_string($club) ? Uuid::fromString($club) : null;
        if (null !== $clubId && null === $this->clubs->find($clubId)) {
            throw new NotFoundHttpException('Not Found');
        }

        return $this->rankings->read($course->id, BoatType::from($boatType), $clubId, $this->currentUser->get()->id);
    }
}
