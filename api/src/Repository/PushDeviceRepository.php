<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\PushDevice;
use App\Entity\User;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\DBAL\Connection;
use Doctrine\DBAL\Types\Types;
use Doctrine\Persistence\ManagerRegistry;
use Symfony\Component\Uid\Uuid;

use function Symfony\Component\Clock\now;

/** @extends ServiceEntityRepository<PushDevice> */
final class PushDeviceRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, PushDevice::class);
    }

    /**
     * Whoever has the token has the phone: its former row goes, even the one of another sailor.
     *
     * @return bool false when the id belongs to another sailor: nothing is saved
     */
    public function save(User $user, Uuid $id, #[\SensitiveParameter] string $token): bool
    {
        return $this
            ->getEntityManager()
            ->getConnection()
            ->transactional(static function (Connection $connection) use ($user, $id, $token): bool {
                $connection->executeStatement(
                    'DELETE FROM push_device WHERE token = :token AND id <> :id',
                    ['token' => $token, 'id' => $id],
                    ['id' => 'uuid'],
                );

                return $connection->executeStatement(<<<'SQL'
                    INSERT INTO push_device AS device (id, user_id, token, created_at)
                    VALUES (:id, :user, :token, :createdAt)
                    ON CONFLICT (id) DO UPDATE SET
                        token = EXCLUDED.token,
                        ticket_id = CASE WHEN device.token = EXCLUDED.token THEN device.ticket_id END
                    WHERE device.user_id = EXCLUDED.user_id
                    SQL, [
                    'id' => $id,
                    'user' => $user->id,
                    'token' => $token,
                    'createdAt' => now(),
                ], [
                    'id' => 'uuid',
                    'user' => 'uuid',
                    'createdAt' => Types::DATETIMETZ_IMMUTABLE,
                ]) > 0;
            });
    }

    /** @return bool false when the sailor has no such phone */
    public function deleteOneOf(User $user, Uuid $id): bool
    {
        /** @var int $count */
        $count = $this
            ->createQueryBuilder('device')
            ->delete()
            ->where('device.id = :id')
            ->andWhere('device.user = :user')
            ->setParameter('id', $id, 'uuid')
            ->setParameter('user', $user)
            ->getQuery()
            ->execute();

        return $count > 0;
    }

    public function deleteOf(User $user): void
    {
        $this
            ->createQueryBuilder('device')
            ->delete()
            ->where('device.user = :user')
            ->setParameter('user', $user)
            ->getQuery()
            ->execute();
    }

    public function deleteToken(#[\SensitiveParameter] string $token): void
    {
        $this
            ->createQueryBuilder('device')
            ->delete()
            ->where('device.token = :token')
            ->setParameter('token', $token)
            ->getQuery()
            ->execute();
    }

    /** @param string|null $ticketId null once the API has read what became of the notification */
    public function setTicket(#[\SensitiveParameter] string $token, ?string $ticketId): void
    {
        $this
            ->createQueryBuilder('device')
            ->update()
            ->set('device.ticketId', ':ticket')
            ->where('device.token = :token')
            ->setParameter('ticket', $ticketId)
            ->setParameter('token', $token)
            ->getQuery()
            ->execute();
    }

    /** @return list<string> */
    public function findTokensOf(Uuid $userId): array
    {
        /** @var list<string> */
        return $this
            ->createQueryBuilder('device')
            ->select('device.token')
            ->where('device.user = :user')
            ->setParameter('user', $userId, 'uuid')
            ->getQuery()
            ->getSingleColumnResult();
    }

    /** @return array<string, string> the tokens, by ticket */
    public function findTokensByTicket(): array
    {
        /** @var list<array{ticketId: string, token: string}> $rows */
        $rows = $this
            ->createQueryBuilder('device')
            ->select('device.ticketId', 'device.token')
            ->where('device.ticketId IS NOT NULL')
            ->getQuery()
            ->getArrayResult();

        return array_column($rows, 'token', 'ticketId');
    }
}
