<?php

declare(strict_types=1);

namespace App\Admin\Form;

/** Checks the shape of the GeoJSON texts of the forms. */
final readonly class GeoJson
{
    /** A list of positions, without an altitude: the columns have two dimensions. */
    public static function isLine(mixed $line): bool
    {
        return self::isListOf($line, self::isPosition(...));
    }

    /** @param callable(mixed): bool $isValid */
    public static function isListOf(mixed $value, callable $isValid): bool
    {
        return \is_array($value) && array_is_list($value) && [] !== $value && array_all($value, $isValid);
    }

    /** A longitude and a latitude, without an altitude. */
    public static function isPosition(mixed $position): bool
    {
        return (
            self::isListOf($position, static fn(mixed $value): bool => \is_int($value) || \is_float($value))
            && \is_array($position)
            && 2 === \count($position)
        );
    }
}
