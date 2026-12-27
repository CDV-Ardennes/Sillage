<?php

declare(strict_types=1);

namespace App\State;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProcessorInterface;
use App\Repository\PushDeviceRepository;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\Uid\Uuid;

/** @implements ProcessorInterface<mixed, null> */
final readonly class DeletePushDeviceProcessor implements ProcessorInterface
{
    public function __construct(
        private CurrentUser $currentUser,
        private PushDeviceRepository $devices,
    ) {}

    #[\Override]
    public function process(mixed $data, Operation $operation, array $uriVariables = [], array $context = []): null
    {
        if (!($uriVariables['id'] ?? null) instanceof Uuid) {
            throw new \LogicException('The operation must have the UUID of the phone in its URI.');
        }

        if (!$this->devices->deleteOneOf($this->currentUser->get(), $uriVariables['id'])) {
            throw new NotFoundHttpException('Not Found');
        }

        return null;
    }
}
