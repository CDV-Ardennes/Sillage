<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/** The release before this one still reads the column. This is accepted, because Sillage isn't live yet (ADR 0016). */
final class Version20261223110000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Drop the former access to the admin (ADR 0024)';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('ALTER TABLE app_user DROP is_admin');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE app_user ADD is_admin BOOLEAN DEFAULT false NOT NULL');
    }
}
