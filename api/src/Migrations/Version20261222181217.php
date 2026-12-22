<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261222181217 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Create the speed sessions (ADR 0021, 0022)';
    }

    public function up(Schema $schema): void
    {
        $this->addSql(
            'CREATE TABLE speed_session (id UUID NOT NULL, boat_type VARCHAR(32) NOT NULL, started_at TIMESTAMP(0) WITH TIME ZONE NOT NULL, ended_at TIMESTAMP(0) WITH TIME ZONE NOT NULL, best_100m DOUBLE PRECISION DEFAULT NULL, best_500m DOUBLE PRECISION DEFAULT NULL, best_1000m DOUBLE PRECISION DEFAULT NULL, best_1nm DOUBLE PRECISION DEFAULT NULL, fixes JSONB NOT NULL, track geography(LINESTRING, 4326) DEFAULT NULL, user_id UUID NOT NULL, PRIMARY KEY (id))',
        );
        $this->addSql('CREATE INDEX IDX_FAEC191AA76ED395 ON speed_session (user_id)');
        $this->addSql(
            'ALTER TABLE speed_session ADD CONSTRAINT FK_FAEC191AA76ED395 FOREIGN KEY (user_id) REFERENCES app_user (id) ON DELETE CASCADE NOT DEFERRABLE',
        );
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP TABLE speed_session');
    }
}
