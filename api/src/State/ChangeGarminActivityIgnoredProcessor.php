<?php

declare(strict_types=1);

namespace App\State;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProcessorInterface;
use App\ApiResource\GarminActivityIgnoredChange;
use App\ApiResource\GarminActivityListItem;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/** @implements ProcessorInterface<GarminActivityIgnoredChange, GarminActivityListItem> */
final readonly class ChangeGarminActivityIgnoredProcessor implements ProcessorInterface
{
    public function __construct(
        private GarminActivityProvider $provider,
        private EntityManagerInterface $entityManager,
    ) {}

    #[\Override]
    public function process(
        mixed $data,
        Operation $operation,
        array $uriVariables = [],
        array $context = [],
    ): GarminActivityListItem {
        $activity = $this->provider->provide($operation, $uriVariables) ?? throw new NotFoundHttpException('Not Found');
        $activity->ignored = $data->ignored;
        $this->entityManager->flush();

        return new GarminActivityListItem(
            $activity->id,
            $activity->sport,
            $activity->device,
            $activity->distance,
            $activity->startedAt,
            $activity->endedAt,
            $activity->ignored,
        );
    }
}
