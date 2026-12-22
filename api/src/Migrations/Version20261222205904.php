<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/** The release before this one adds profiles without the column: it needs its default value (ADR 0016). */
final class Version20261222205904 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Add the access to the admin (ADR 0024)';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('ALTER TABLE app_user ADD is_admin BOOLEAN DEFAULT false NOT NULL');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE app_user DROP is_admin');
    }
}
