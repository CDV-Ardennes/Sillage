<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/** Production has no fixtures: this migration also gives it the first course. CourseFixtures replaces it in dev and test. */
final class Version20261222212539 extends AbstractMigration
{
    private const string START_LINE = '{"type":"LineString","coordinates":[[4.591939,49.873891],[4.590103,49.870352]]}';

    private const string FINISH_LINE = '{"type":"LineString","coordinates":[[4.618596,49.868369],[4.616961,49.86522]]}';

    public function getDescription(): string
    {
        return 'Add the courses, the times of the sessions on them, and the "Classique du Lac" (ADR 0025)';
    }

    public function up(Schema $schema): void
    {
        $this->addSql(
            'CREATE TABLE course (id UUID NOT NULL, name VARCHAR(255) NOT NULL, start_line geography(LINESTRING, 4326) NOT NULL, finish_line geography(LINESTRING, 4326) NOT NULL, direction VARCHAR(16) NOT NULL, PRIMARY KEY (id))',
        );
        $this->addSql(
            'CREATE TABLE speed_session_course_time (time_ms INT DEFAULT NULL, direction VARCHAR(16) DEFAULT NULL, session_id UUID NOT NULL, course_id UUID NOT NULL, PRIMARY KEY (session_id, course_id))',
        );
        $this->addSql('CREATE INDEX IDX_E419AC95613FECDF ON speed_session_course_time (session_id)');
        $this->addSql('CREATE INDEX IDX_E419AC95591CC992 ON speed_session_course_time (course_id)');
        $this->addSql(
            'ALTER TABLE speed_session_course_time ADD CONSTRAINT FK_E419AC95613FECDF FOREIGN KEY (session_id) REFERENCES speed_session (id) ON DELETE CASCADE NOT DEFERRABLE',
        );
        $this->addSql(
            'ALTER TABLE speed_session_course_time ADD CONSTRAINT FK_E419AC95591CC992 FOREIGN KEY (course_id) REFERENCES course (id) ON DELETE CASCADE NOT DEFERRABLE',
        );
        $this->addSql(
            'INSERT INTO course (id, name, start_line, finish_line, direction) VALUES (:id, :name, ST_GeomFromGeoJSON(:start)::geography, ST_GeomFromGeoJSON(:finish)::geography, :direction)',
            [
                'id' => '019b4622-6a00-7000-8000-000000000003',
                'name' => 'Classique du Lac',
                'start' => self::START_LINE,
                'finish' => self::FINISH_LINE,
                'direction' => 'any',
            ],
        );
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE speed_session_course_time DROP CONSTRAINT FK_E419AC95613FECDF');
        $this->addSql('ALTER TABLE speed_session_course_time DROP CONSTRAINT FK_E419AC95591CC992');
        $this->addSql('DROP TABLE speed_session_course_time');
        $this->addSql('DROP TABLE course');
    }
}
