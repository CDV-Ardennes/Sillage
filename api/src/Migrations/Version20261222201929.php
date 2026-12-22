<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/** The release before this one adds sessions without the column "ranked": it needs its default value (ADR 0016). */
final class Version20261222201929 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Add the rankings: the best speeds in each area, and the sessions taken out (ADR 0023)';
    }

    public function up(Schema $schema): void
    {
        $this->addSql(
            'CREATE TABLE speed_session_area_best (best_100m DOUBLE PRECISION DEFAULT NULL, best_500m DOUBLE PRECISION DEFAULT NULL, best_1000m DOUBLE PRECISION DEFAULT NULL, best_1nm DOUBLE PRECISION DEFAULT NULL, session_id UUID NOT NULL, area_id UUID NOT NULL, PRIMARY KEY (session_id, area_id))',
        );
        $this->addSql('CREATE INDEX IDX_64A48FF613FECDF ON speed_session_area_best (session_id)');
        $this->addSql('CREATE INDEX IDX_64A48FFBD0F409C ON speed_session_area_best (area_id)');
        $this->addSql(
            'ALTER TABLE speed_session_area_best ADD CONSTRAINT FK_64A48FF613FECDF FOREIGN KEY (session_id) REFERENCES speed_session (id) ON DELETE CASCADE NOT DEFERRABLE',
        );
        $this->addSql(
            'ALTER TABLE speed_session_area_best ADD CONSTRAINT FK_64A48FFBD0F409C FOREIGN KEY (area_id) REFERENCES record_area (id) ON DELETE CASCADE NOT DEFERRABLE',
        );
        $this->addSql('ALTER TABLE speed_session ADD ranked BOOLEAN DEFAULT true NOT NULL');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE speed_session_area_best DROP CONSTRAINT FK_64A48FF613FECDF');
        $this->addSql('ALTER TABLE speed_session_area_best DROP CONSTRAINT FK_64A48FFBD0F409C');
        $this->addSql('DROP TABLE speed_session_area_best');
        $this->addSql('ALTER TABLE speed_session DROP ranked');
    }
}
