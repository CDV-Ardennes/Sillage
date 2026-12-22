<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Production has no fixtures: this migration gives it the two lakes of the Ardennes.
 *
 * The outlines come from OpenStreetMap (ways 42271957 and 42271988), © OpenStreetMap contributors, ODbL 1.0. They are
 * the ones of RecordAreaFixtures, which replaces these rows in dev and test.
 */
final class Version20261222140000 extends AbstractMigration
{
    private const string VIEILLES_FORGES_ID = '019b4622-6a00-7000-8000-000000000001';

    private const string VIEILLES_FORGES = '{"type":"Polygon","coordinates":[[[4.58159,49.86671],[4.58133,49.86635],[4.58188,49.86593],[4.58433,49.86596],[4.58531,49.86649],[4.5874,49.8667],[4.59346,49.86792],[4.59555,49.86899],[4.59841,49.86843],[4.60155,49.86728],[4.60397,49.86711],[4.60452,49.86663],[4.60596,49.86619],[4.61904,49.86464],[4.62463,49.86294],[4.62782,49.86147],[4.62852,49.86137],[4.62901,49.86077],[4.6312,49.86025],[4.63222,49.86076],[4.63176,49.86119],[4.63176,49.86199],[4.62874,49.86349],[4.6275,49.86507],[4.62625,49.86605],[4.62578,49.86697],[4.62499,49.86733],[4.62349,49.8673],[4.61961,49.86865],[4.61444,49.86947],[4.61285,49.87025],[4.60949,49.87062],[4.6079,49.87145],[4.60563,49.87145],[4.6027,49.87222],[4.60089,49.873],[4.59955,49.87283],[4.59813,49.8734],[4.59527,49.87353],[4.59183,49.87451],[4.58986,49.87561],[4.58653,49.8757],[4.58604,49.87531],[4.5862,49.87423],[4.58708,49.8725],[4.58983,49.86986],[4.58994,49.86946],[4.58943,49.86908],[4.58703,49.86868],[4.58463,49.86796],[4.58159,49.86671]]]}';

    private const string BAIRON_ID = '019b4622-6a00-7000-8000-000000000002';

    private const string BAIRON = '{"type":"Polygon","coordinates":[[[4.7664,49.53178],[4.767,49.53173],[4.7674,49.53104],[4.76916,49.52963],[4.7693,49.5291],[4.77046,49.52805],[4.77681,49.52626],[4.77975,49.52322],[4.78195,49.52227],[4.78342,49.52186],[4.78729,49.52161],[4.79035,49.5211],[4.79187,49.52129],[4.79461,49.52231],[4.79241,49.52591],[4.79172,49.52604],[4.78863,49.52531],[4.78535,49.52528],[4.78208,49.52678],[4.78071,49.52877],[4.78007,49.52922],[4.77693,49.53014],[4.77311,49.53178],[4.76982,49.53415],[4.76823,49.53472],[4.76794,49.53515],[4.76447,49.537],[4.7638,49.53826],[4.76462,49.53973],[4.7633,49.54009],[4.76228,49.53954],[4.76217,49.53891],[4.7606,49.53897],[4.75982,49.53828],[4.75996,49.5359],[4.7612,49.53487],[4.76383,49.53363],[4.7664,49.53178]]]}';

    public function getDescription(): string
    {
        return 'Add the record areas of the Ardennes (ADR 0016)';
    }

    public function up(Schema $schema): void
    {
        foreach ([
            [self::VIEILLES_FORGES_ID, 'Lac des Vieilles-Forges', self::VIEILLES_FORGES],
            [self::BAIRON_ID, 'Lac de Bairon', self::BAIRON],
        ] as [$id, $name, $polygon]) {
            // A dev database that already has the fixtures must not get each lake twice.
            $this->addSql(
                'INSERT INTO record_area (id, name, polygon) SELECT :id, :name, ST_GeomFromGeoJSON(:polygon)::geography WHERE NOT EXISTS (SELECT 1 FROM record_area WHERE name = :name)',
                ['id' => $id, 'name' => $name, 'polygon' => $polygon],
            );
        }
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DELETE FROM record_area WHERE id IN (:first, :second)', [
            'first' => self::VIEILLES_FORGES_ID,
            'second' => self::BAIRON_ID,
        ]);
    }
}
