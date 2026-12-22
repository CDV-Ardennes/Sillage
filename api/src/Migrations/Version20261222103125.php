<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261222103125 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Create the profiles of the sailors (ADR 0014)';
    }

    public function up(Schema $schema): void
    {
        $this->addSql(
            'CREATE TABLE app_user (id UUID NOT NULL, coupee_subject VARCHAR(255) NOT NULL, nickname VARCHAR(24) NOT NULL, nickname_canonical VARCHAR(48) NOT NULL, created_at TIMESTAMP(0) WITH TIME ZONE NOT NULL, PRIMARY KEY (id))',
        );
        $this->addSql('CREATE UNIQUE INDEX uniq_app_user_coupee_subject ON app_user (coupee_subject)');
        $this->addSql('CREATE UNIQUE INDEX uniq_app_user_nickname ON app_user (nickname_canonical)');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP TABLE app_user');
    }
}
