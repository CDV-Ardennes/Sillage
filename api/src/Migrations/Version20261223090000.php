<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261223090000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Add the clubs, their logos and the club of each sailor (ADR 0029)';
    }

    public function up(Schema $schema): void
    {
        $this->addSql(
            'CREATE TABLE club_logo (id UUID NOT NULL, image BYTEA NOT NULL, type VARCHAR(16) NOT NULL, created_at TIMESTAMP(0) WITH TIME ZONE NOT NULL, PRIMARY KEY (id))',
        );
        $this->addSql(
            'CREATE TABLE club (id UUID NOT NULL, name VARCHAR(255) NOT NULL, town VARCHAR(255) NOT NULL, location geography(POINT, 4326) NOT NULL, logo_id UUID DEFAULT NULL, PRIMARY KEY (id))',
        );
        $this->addSql('CREATE UNIQUE INDEX UNIQ_B8EE3872F98F144A ON club (logo_id)');
        $this->addSql(
            'ALTER TABLE club ADD CONSTRAINT FK_B8EE3872F98F144A FOREIGN KEY (logo_id) REFERENCES club_logo (id)',
        );
        $this->addSql('ALTER TABLE app_user ADD club_id UUID DEFAULT NULL');
        $this->addSql(
            'ALTER TABLE app_user ADD CONSTRAINT FK_88BDF3E961190A32 FOREIGN KEY (club_id) REFERENCES club (id) ON DELETE SET NULL NOT DEFERRABLE',
        );
        $this->addSql('CREATE INDEX IDX_88BDF3E961190A32 ON app_user (club_id)');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE app_user DROP club_id');
        $this->addSql('DROP TABLE club');
        $this->addSql('DROP TABLE club_logo');
    }
}
