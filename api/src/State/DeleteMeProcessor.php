<?php

declare(strict_types=1);

namespace App\State;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProcessorInterface;
use App\Garmin\Disconnector;
use Doctrine\ORM\EntityManagerInterface;

/** @implements ProcessorInterface<mixed, null> */
final readonly class DeleteMeProcessor implements ProcessorInterface
{
    public function __construct(
        private CurrentUser $currentUser,
        private Disconnector $disconnector,
        private EntityManagerInterface $entityManager,
    ) {}

    #[\Override]
    public function process(mixed $data, Operation $operation, array $uriVariables = [], array $context = []): null
    {
        $user = $this->currentUser->get();
        // First, because it needs the tokens. When Garmin doesn't answer, nothing is deleted (ADR 0028).
        $this->disconnector->disconnect($user);
        $this->entityManager->remove($user);
        $this->entityManager->flush();

        return null;
    }
}
