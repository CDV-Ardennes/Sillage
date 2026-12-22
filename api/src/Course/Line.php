<?php

declare(strict_types=1);

namespace App\Course;

/**
 * A line of a course. The positions are on a plane, longitude and latitude, as in the record areas (ADR 0023): the
 * share of a segment before the line is the same on this plane and in meters.
 */
final readonly class Line
{
    private float $longitude;
    private float $latitude;
    private float $width;
    private float $height;

    /** @param array{coordinates: list<array{float, float}>, ...} $line GeoJSON line of two points */
    public function __construct(array $line)
    {
        [[$this->longitude, $this->latitude], [$longitude, $latitude]] = $line['coordinates'];
        $this->width = $longitude - $this->longitude;
        $this->height = $latitude - $this->latitude;
    }

    /**
     * Zero on the line and on its extension, positive on one side, negative on the other.
     *
     * @param array{latitude: float, longitude: float, ...} $point
     */
    private function side(array $point): float
    {
        return (
            ($this->width * ($point['latitude'] - $this->latitude))
            - ($this->height * ($point['longitude'] - $this->longitude))
        );
    }

    /**
     * Where the segment crosses the line, from 0 (its first point) to 1. Null when it doesn't. A point exactly on the
     * line is always on the same side: the segments before and after it can't both cross for one passage.
     *
     * @param array{latitude: float, longitude: float, ...} $from
     * @param array{latitude: float, longitude: float, ...} $to
     */
    public function crossedAt(array $from, array $to): ?float
    {
        $before = $this->side($from);
        $after = $this->side($to);
        if ($before >= 0.0 === $after >= 0.0) {
            return null;
        }

        $share = $before / ($before - $after);
        $longitude = $from['longitude'] + ($share * ($to['longitude'] - $from['longitude'])) - $this->longitude;
        $latitude = $from['latitude'] + ($share * ($to['latitude'] - $from['latitude'])) - $this->latitude;
        // From 0 to 1 between the two ends of the line. Outside, only its extension is crossed.
        $position =
            (($longitude * $this->width) + ($latitude * $this->height)) / ($this->width ** 2 + $this->height ** 2);

        return $position >= 0.0 && $position <= 1.0 ? $share : null;
    }
}
