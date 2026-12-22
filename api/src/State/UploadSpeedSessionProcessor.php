<?php

declare(strict_types=1);

namespace App\State;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProcessorInterface;
use App\ApiResource\SpeedSessionListItem;
use App\ApiResource\SpeedSessionUpload;
use App\Entity\SpeedSession;
use App\Entity\User;
use App\Repository\SpeedSessionRepository;
use App\Speed\AreaBestWriter;
use Doctrine\DBAL\Exception\UniqueConstraintViolationException;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\ObjectMapper\ObjectMapperInterface;
use Symfony\Component\Uid\Uuid;

/**
 * Saves a session once, whatever the number of times that the phone sends it (ADR 0021), with its best speeds in
 * each record area (ADR 0023).
 *
 * @implements ProcessorInterface<SpeedSessionUpload, SpeedSessionListItem>
 */
final readonly class UploadSpeedSessionProcessor implements ProcessorInterface
{
    public function __construct(
        private CurrentUser $currentUser,
        private SpeedSessionRepository $sessions,
        private EntityManagerInterface $entityManager,
        private AreaBestWriter $areaBests,
        private ObjectMapperInterface $objectMapper,
    ) {}

    #[\Override]
    public function process(
        mixed $data,
        Operation $operation,
        array $uriVariables = [],
        array $context = [],
    ): SpeedSessionListItem {
        if (!($uriVariables['id'] ?? null) instanceof Uuid) {
            throw new \LogicException('The operation must have the UUID of the session in its URI.');
        }

        $user = $this->currentUser->get();
        $session = $this->sessions->find($uriVariables['id']) ?? $this->create($uriVariables['id'], $user, $data);
        if ($session->user !== $user) {
            // The same answer as GET: it doesn't tell that the session exists.
            throw new NotFoundHttpException('Not Found');
        }

        return $this->objectMapper->map($session, SpeedSessionListItem::class);
    }

    private function create(Uuid $id, User $user, SpeedSessionUpload $upload): SpeedSession
    {
        $session = new SpeedSession(
            $id,
            $user,
            $upload->boatType,
            $upload->startedAt,
            $upload->endedAt,
            $upload->best100m,
            $upload->best500m,
            $upload->best1000m,
            $upload->best1nm,
            array_map(self::keepKnownFields(...), $upload->fixes),
        );

        try {
            $this->entityManager->wrapInTransaction(function () use ($session): void {
                $this->entityManager->persist($session);
                $this->entityManager->flush();
                $this->areaBests->write($session);
            });
        } catch (UniqueConstraintViolationException $exception) {
            // Two requests at the same time. The phone sends the session again later, and finds it.
            throw new ConflictHttpException('This session is being saved.', $exception);
        }

        return $session;
    }

    /**
     * @param array{time: int, latitude: float|int, longitude: float|int, speed: float|int, accuracy?: float|int|null} $fix
     *
     * @return array{time: int, latitude: float, longitude: float, speed: float, accuracy: float|null}
     */
    private static function keepKnownFields(array $fix): array
    {
        $accuracy = $fix['accuracy'] ?? null;

        return [
            'time' => $fix['time'],
            'latitude' => (float) $fix['latitude'],
            'longitude' => (float) $fix['longitude'],
            'speed' => (float) $fix['speed'],
            'accuracy' => null === $accuracy ? null : (float) $accuracy,
        ];
    }
}
