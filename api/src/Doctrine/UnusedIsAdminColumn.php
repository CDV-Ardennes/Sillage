<?php

declare(strict_types=1);

namespace App\Doctrine;

use Doctrine\Bundle\DoctrineBundle\Attribute\AsDoctrineListener;
use Doctrine\DBAL\Schema\Column;
use Doctrine\DBAL\Schema\TableEditor;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Tools\Event\GenerateSchemaEventArgs;
use Doctrine\ORM\Tools\ToolEvents;

/**
 * Keeps the column app_user.is_admin in the schema: no entity reads it, but the previous release does (ADR 0016).
 * Without this class, doctrine:schema:validate fails, and doctrine:migrations:diff drops the column too early.
 *
 * The next release deletes this class and drops the column (ADR 0024).
 */
#[AsDoctrineListener(ToolEvents::postGenerateSchema)]
final readonly class UnusedIsAdminColumn
{
    public function postGenerateSchema(GenerateSchemaEventArgs $event): void
    {
        $column = Column::editor()
            ->setUnquotedName('is_admin')
            ->setTypeName(Types::BOOLEAN)
            ->setDefaultValue(false)
            ->create();
        $event->setSchema(
            $event
                ->getSchema()
                ->edit()
                ->modifyTableByUnquotedName('app_user', static function (TableEditor $table) use ($column): void {
                    $table->addColumn($column);
                })
                ->create(),
        );
    }
}
