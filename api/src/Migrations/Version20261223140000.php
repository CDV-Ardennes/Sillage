<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261223140000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Keep all the lines of a course in one column, and the split times of the sessions (ADR 0025)';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('ALTER TABLE course ADD lines geography(MULTILINESTRING, 4326) DEFAULT NULL');
        $this->addSql('UPDATE course SET lines = ST_Collect(start_line::geometry, finish_line::geometry)::geography');
        $this->addSql('ALTER TABLE course ALTER lines SET NOT NULL');
        $this->addSql('ALTER TABLE course DROP start_line');
        $this->addSql('ALTER TABLE course DROP finish_line');
        $this->addSql("ALTER TABLE speed_session_course_time ADD splits JSONB DEFAULT '[]' NOT NULL");
        $this->addSql('ALTER TABLE speed_session_course_time ALTER splits DROP DEFAULT');
    }

    /** The intermediate lines are lost. The times on their courses are then those of the former route. */
    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE course ADD start_line geography(LINESTRING, 4326) DEFAULT NULL');
        $this->addSql('ALTER TABLE course ADD finish_line geography(LINESTRING, 4326) DEFAULT NULL');
        $this->addSql(<<<'SQL'
            UPDATE course SET
                start_line = ST_GeometryN(lines::geometry, 1)::geography,
                finish_line = ST_GeometryN(lines::geometry, ST_NumGeometries(lines::geometry))::geography
            SQL);
        $this->addSql('ALTER TABLE course ALTER start_line SET NOT NULL');
        $this->addSql('ALTER TABLE course ALTER finish_line SET NOT NULL');
        $this->addSql('ALTER TABLE course DROP lines');
        $this->addSql('ALTER TABLE speed_session_course_time DROP splits');
    }
}
