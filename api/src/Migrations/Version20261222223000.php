<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/** The release before this one reads app_user.is_admin: a later release drops the column (ADR 0016). */
final class Version20261222223000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Add the emails that open the admin (ADR 0024)';
    }

    public function up(Schema $schema): void
    {
        $this->addSql(
            'CREATE TABLE admin (id UUID NOT NULL, email VARCHAR(255) NOT NULL, created_at TIMESTAMP(0) WITH TIME ZONE NOT NULL, PRIMARY KEY (id))',
        );
        $this->addSql('CREATE UNIQUE INDEX uniq_admin_email ON admin (email)');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP TABLE admin');
    }
}
