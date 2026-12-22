<?php

declare(strict_types=1);

namespace App\Admin\Form;

/** Reads a GeoJSON collection of lines. */
final readonly class GeoJsonLines
{
    /**
     * The lines of a collection, with their names. Empty when the text isn't a collection of lines only.
     *
     * @return list<array{name: string|null, line: array{type: 'LineString', coordinates: list<array{float, float}>}}>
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

        /** @var list<array{properties?: array{name?: string}|null, geometry: array{coordinates: list<array{float, float}>}}> $features */
        $features = $collection['features'] ?? [];

        return array_map(static fn(array $feature): array => [
            'name' => $feature['properties']['name'] ?? null,
            'line' => ['type' => 'LineString', 'coordinates' => $feature['geometry']['coordinates']],
        ], $features);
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
