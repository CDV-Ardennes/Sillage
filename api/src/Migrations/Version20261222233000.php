<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/** The release before this one doesn't write the column: the default value of the database fills it (ADR 0016). */
final class Version20261222233000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Add the source of the speed sessions (ADR 0027)';
    }

    public function up(Schema $schema): void
    {
        $this->addSql("ALTER TABLE speed_session ADD source VARCHAR(16) DEFAULT 'phone' NOT NULL");
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE speed_session DROP source');
    }
}
