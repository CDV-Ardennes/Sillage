<?php

declare(strict_types=1);

namespace App\State;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProcessorInterface;
use App\ApiResource\SpeedSessionListItem;
use App\ApiResource\SpeedSessionRankedChange;
use App\Repository\SpeedSessionRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\ObjectMapper\ObjectMapperInterface;

/** @implements ProcessorInterface<SpeedSessionRankedChange, SpeedSessionListItem> */
final readonly class ChangeSpeedSessionRankedProcessor implements ProcessorInterface
{
    public function __construct(
        private CurrentUser $currentUser,
        private SpeedSessionRepository $sessions,
        private EntityManagerInterface $entityManager,
        private ObjectMapperInterface $objectMapper,
    ) {}

    #[\Override]
    public function process(
        mixed $data,
        Operation $operation,
        array $uriVariables = [],
        array $context = [],
    ): SpeedSessionListItem {
        $session = $this->sessions->findOneBy([
            'id' => $uriVariables['id'] ?? null,
            'user' => $this->currentUser->get(),
        ]) ?? throw new NotFoundHttpException('Not Found');
        $session->ranked = $data->ranked;
        $this->entityManager->flush();

        return $this->objectMapper->map($session, SpeedSessionListItem::class);
    }
}
