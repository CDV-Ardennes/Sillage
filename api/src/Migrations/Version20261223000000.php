<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261223000000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Add the connections to Garmin and the activities to import (ADR 0028)';
    }

    public function up(Schema $schema): void
    {
        $this->addSql(
            'CREATE TABLE garmin_activity (id UUID NOT NULL, sport VARCHAR(32) NOT NULL, device VARCHAR(100) DEFAULT NULL, distance DOUBLE PRECISION DEFAULT NULL, started_at TIMESTAMP(0) WITH TIME ZONE NOT NULL, ended_at TIMESTAMP(0) WITH TIME ZONE NOT NULL, fixes JSONB NOT NULL, ignored BOOLEAN DEFAULT false NOT NULL, user_id UUID NOT NULL, PRIMARY KEY (id))',
        );
        $this->addSql('CREATE INDEX idx_garmin_activity_started_at ON garmin_activity (started_at)');
        $this->addSql('CREATE INDEX IDX_F3614782A76ED395 ON garmin_activity (user_id)');
        $this->addSql(
            'CREATE TABLE garmin_connection (id UUID NOT NULL, garmin_user_id VARCHAR(64) NOT NULL, access_token TEXT NOT NULL, refresh_token TEXT NOT NULL, access_token_expires_at TIMESTAMP(0) WITH TIME ZONE NOT NULL, refresh_token_expires_at TIMESTAMP(0) WITH TIME ZONE NOT NULL, activities_shared BOOLEAN NOT NULL, connected_at TIMESTAMP(0) WITH TIME ZONE NOT NULL, user_id UUID NOT NULL, PRIMARY KEY (id))',
        );
        $this->addSql('CREATE UNIQUE INDEX uniq_garmin_connection_user ON garmin_connection (user_id)');
        $this->addSql('CREATE UNIQUE INDEX uniq_garmin_connection_garmin_user ON garmin_connection (garmin_user_id)');
        $this->addSql(
            'ALTER TABLE garmin_activity ADD CONSTRAINT FK_F3614782A76ED395 FOREIGN KEY (user_id) REFERENCES app_user (id) ON DELETE CASCADE NOT DEFERRABLE',
        );
        $this->addSql(
            'ALTER TABLE garmin_connection ADD CONSTRAINT FK_F1720FF3A76ED395 FOREIGN KEY (user_id) REFERENCES app_user (id) ON DELETE CASCADE NOT DEFERRABLE',
        );
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP TABLE garmin_activity');
        $this->addSql('DROP TABLE garmin_connection');
    }
}
