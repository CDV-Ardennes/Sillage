<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261222093549 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Create the record areas (ADR 0003)';
    }

    public function up(Schema $schema): void
    {
        $this->addSql(
            'CREATE TABLE record_area (id UUID NOT NULL, name VARCHAR(255) NOT NULL, polygon geography(POLYGON, 4326) NOT NULL, PRIMARY KEY (id))',
        );
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP TABLE record_area');
    }
}
