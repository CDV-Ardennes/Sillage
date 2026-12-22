<?php

declare(strict_types=1);

namespace App\Doctrine;

use ApiPlatform\Doctrine\Orm\Extension\QueryCollectionExtensionInterface;
use ApiPlatform\Doctrine\Orm\Extension\QueryItemExtensionInterface;
use ApiPlatform\Doctrine\Orm\Util\QueryNameGeneratorInterface;
use ApiPlatform\Metadata\Operation;
use App\ApiResource\SpeedSessionListItem;
use App\Entity\SpeedSession;
use App\State\CurrentUser;
use Doctrine\ORM\QueryBuilder;

/** A sailor only reads their own sessions. Another one doesn't exist for them. */
final readonly class OwnSpeedSessionsExtension implements QueryCollectionExtensionInterface, QueryItemExtensionInterface
{
    /** The parameters of the constructor of SpeedSessionListItem, in order. */
    private const array LIST_FIELDS = [
        'id',
        'boatType',
        'startedAt',
        'endedAt',
        'best100m',
        'best500m',
        'best1000m',
        'best1nm',
        'ranked',
        'source',
    ];

    public function __construct(
        private CurrentUser $currentUser,
    ) {}

    #[\Override]
    public function applyToCollection(
        QueryBuilder $queryBuilder,
        QueryNameGeneratorInterface $queryNameGenerator,
        string $resourceClass,
        ?Operation $operation = null,
        array $context = [],
    ): void {
        if (SpeedSession::class !== $resourceClass) {
            return;
        }

        // Without the entity, the points stay in the database: a page of sessions has many of them.
        $alias = $queryBuilder->getRootAliases()[0];
        $queryBuilder->select(\sprintf(
            'NEW %s(%s)',
            SpeedSessionListItem::class,
            implode(', ', array_map(static fn(string $field): string => $alias . '.' . $field, self::LIST_FIELDS)),
        ));
        $this->keepOwn($queryBuilder, $queryNameGenerator);
    }

    // @mago-expect lint:excessive-parameter-list - The signature is the one of API Platform.
    #[\Override]
    public function applyToItem(
        QueryBuilder $queryBuilder,
        QueryNameGeneratorInterface $queryNameGenerator,
        string $resourceClass,
        array $identifiers,
        ?Operation $operation = null,
        array $context = [],
    ): void {
        if (SpeedSession::class === $resourceClass) {
            $this->keepOwn($queryBuilder, $queryNameGenerator);
        }
    }

    private function keepOwn(QueryBuilder $queryBuilder, QueryNameGeneratorInterface $names): void
    {
        $user = $names->generateJoinAlias('user');
        $subject = $names->generateParameterName('subject');
        $queryBuilder
            ->innerJoin(\sprintf('%s.user', $queryBuilder->getRootAliases()[0]), $user)
            ->andWhere(\sprintf('%s.coupeeSubject = :%s', $user, $subject))
            ->setParameter($subject, $this->currentUser->subject());
    }
}
