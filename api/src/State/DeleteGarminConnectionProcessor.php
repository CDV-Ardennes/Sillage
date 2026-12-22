<?php

declare(strict_types=1);

namespace App\State;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProcessorInterface;
use App\Garmin\Disconnector;

/** @implements ProcessorInterface<mixed, null> */
final readonly class DeleteGarminConnectionProcessor implements ProcessorInterface
{
    public function __construct(
        private CurrentUser $currentUser,
        private Disconnector $disconnector,
    ) {}

    #[\Override]
    public function process(mixed $data, Operation $operation, array $uriVariables = [], array $context = []): null
    {
        $this->disconnector->disconnect($this->currentUser->get());

        return null;
    }
}
