<?php

declare(strict_types=1);

namespace App\State;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProcessorInterface;
use App\Repository\GarminActivityRepository;
use App\Repository\SpeedSessionRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\Uid\Uuid;

/**
 * The phone also deletes the sessions that it didn't send yet: the activity of Garmin is then still here, and must not be
 * offered again (ADR 0020).
 *
 * @implements ProcessorInterface<mixed, null>
 */
final readonly class DeleteSpeedSessionProcessor implements ProcessorInterface
{
    public function __construct(
        private CurrentUser $currentUser,
        private SpeedSessionRepository $sessions,
        private GarminActivityRepository $garminActivities,
        private EntityManagerInterface $entityManager,
    ) {}

    #[\Override]
    public function process(mixed $data, Operation $operation, array $uriVariables = [], array $context = []): null
    {
        if (!($uriVariables['id'] ?? null) instanceof Uuid) {
            throw new \LogicException('The operation must have the UUID of the session in its URI.');
        }

        $id = $uriVariables['id'];
        $user = $this->currentUser->get();
        $isFound = $this->entityManager->wrapInTransaction(function () use ($user, $id): bool {
            $isDeleted = $this->sessions->deleteOneOf($user, $id);
            $isIgnored = $this->garminActivities->ignore($user, $id);

            return $isDeleted || $isIgnored;
        });
        if (!$isFound) {
            throw new NotFoundHttpException('Not Found');
        }

        return null;
    }
}
