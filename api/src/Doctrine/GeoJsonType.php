<?php

declare(strict_types=1);

namespace App\Doctrine;

use Doctrine\DBAL\Platforms\AbstractPlatform;
use Doctrine\DBAL\Types\Exception\InvalidFormat;
use Doctrine\DBAL\Types\Exception\InvalidType;
use Jsor\Doctrine\PostGIS\Types\GeographyType;

/**
 * A `geography` column of one geometry type, read and written as a GeoJSON geometry (ADR 0003).
 */
abstract class GeoJsonType extends GeographyType
{
    /** The name of the type in Doctrine. */
    public const string NAME = '';

    /** The geometry type of PostGIS, in upper case. */
    protected const string GEOMETRY_TYPE = '';

    /** The same declaration as the introspected column, so that the schema comparison finds no difference. */
    #[\Override]
    public function getSQLDeclaration(array $column, AbstractPlatform $platform): string
    {
        return \sprintf('geography(%s, 4326)', static::GEOMETRY_TYPE);
    }

    /** The database type `geography` stays mapped to the type of jsor/doctrine-postgis. */
    #[\Override]
    public function getMappedDatabaseTypes(AbstractPlatform $platform): array
    {
        return [];
    }

    #[\Override]
    public function convertToPHPValueSQL($sqlExpr, $platform): string
    {
        return \sprintf('ST_AsGeoJSON(%s)', $sqlExpr);
    }

    #[\Override]
    public function convertToDatabaseValueSQL($sqlExpr, AbstractPlatform $platform): string
    {
        return \sprintf('ST_GeomFromGeoJSON(%s)::geography', $sqlExpr);
    }

    #[\Override]
    public function convertToDatabaseValue(mixed $value, AbstractPlatform $platform): ?string
    {
        if (null === $value) {
            return null;
        }

        if (!\is_array($value)) {
            throw InvalidType::new($value, static::NAME, ['null', 'array']);
        }

        return json_encode($value, \JSON_THROW_ON_ERROR | \JSON_PRESERVE_ZERO_FRACTION);
    }

    /** @return array<array-key, mixed>|null */
    #[\Override]
    public function convertToPHPValue(mixed $value, AbstractPlatform $platform): ?array
    {
        if (null === $value) {
            return null;
        }

        /** @var array<array-key, mixed>|null $geometry */
        $geometry = \is_string($value) ? json_decode($value, associative: true) : null;
        if (null === $geometry) {
            throw InvalidFormat::new(get_debug_type($value), static::NAME, 'GeoJSON');
        }

        return $geometry;
    }
}
