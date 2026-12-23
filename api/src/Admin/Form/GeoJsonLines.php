<?php

declare(strict_types=1);

namespace App\Admin\Form;

/** Reads a GeoJSON collection of lines. */
final readonly class GeoJsonLines
{
    /**
     * The points of each line of a collection. Empty when the text isn't a collection of lines only.
     *
     * @return list<list<array{float, float}>>
     */
    public static function read(string $text): array
    {
        /** @var array{type?: string, features?: array<array-key, mixed>}|bool|float|int|string|null $collection */
        $collection = json_decode($text, associative: true);
        if (!\is_array($collection) || 'FeatureCollection' !== ($collection['type'] ?? null)) {
            return [];
        }

        if (!GeoJson::isListOf($collection['features'] ?? null, self::isLineFeature(...))) {
            return [];
        }

        /** @var list<array{geometry: array{coordinates: list<array{float, float}>}}> $features */
        $features = $collection['features'] ?? [];

        return array_map(static fn(array $feature): array => $feature['geometry']['coordinates'], $features);
    }

    private static function isLineFeature(mixed $feature): bool
    {
        return (
            \is_array($feature)
            && \is_array($feature['geometry'] ?? null)
            && 'LineString' === ($feature['geometry']['type'] ?? null)
            && GeoJson::isLine($feature['geometry']['coordinates'] ?? null)
        );
    }
}
