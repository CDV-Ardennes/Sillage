<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261227152442 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Add the phones to notify of the new activities of Garmin (ADR 0033)';
    }

    public function up(Schema $schema): void
    {
        $this->addSql(
            'CREATE TABLE push_device (id UUID NOT NULL, token VARCHAR(255) NOT NULL, created_at TIMESTAMP(0) WITH TIME ZONE NOT NULL, ticket_id VARCHAR(64) DEFAULT NULL, user_id UUID NOT NULL, PRIMARY KEY (id))',
        );
        $this->addSql('CREATE UNIQUE INDEX uniq_push_device_token ON push_device (token)');
        $this->addSql('CREATE INDEX IDX_229567AEA76ED395 ON push_device (user_id)');
        $this->addSql(
            'ALTER TABLE push_device ADD CONSTRAINT FK_229567AEA76ED395 FOREIGN KEY (user_id) REFERENCES app_user (id) ON DELETE CASCADE NOT DEFERRABLE',
        );
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP TABLE push_device');
    }
}
