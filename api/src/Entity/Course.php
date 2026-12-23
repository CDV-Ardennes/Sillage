<?php

declare(strict_types=1);

namespace App\Entity;

use App\Doctrine\GeoJsonMultiLineStringType;
use App\Repository\CourseRepository;
use App\Validator\CourseLines;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Uid\Uuid;
use Symfony\Component\Uid\UuidV7;
use Symfony\Component\Validator\Constraints as Assert;

/** Lines on the water, which the sessions cross in order and between which they are timed (ADR 0025). */
#[ORM\Entity(repositoryClass: CourseRepository::class)]
class Course
{
    #[ORM\Id]
    #[ORM\Column(type: 'uuid')]
    public private(set) Uuid $id;

    #[ORM\Column(length: 255)]
    #[Assert\NotBlank]
    #[Assert\Length(max: 255)]
    public private(set) string $name;

    /**
     * The start line, the intermediate lines in order, then the finish line. Each one has two points, longitude first.
     *
     * @var array{type: 'MultiLineString', coordinates: list<list<array{float, float}>>}
     */
    #[ORM\Column(type: GeoJsonMultiLineStringType::NAME)]
    #[CourseLines]
    public private(set) array $lines;

    #[ORM\Column(length: 16)]
    public private(set) CourseDirection $direction;

    /** @var array{type: 'LineString', coordinates: list<array{float, float}>} */
    public array $startLine {
        get => self::toLine($this->lines['coordinates'][0]);
    }

    /** @var array{type: 'LineString', coordinates: list<array{float, float}>} */
    public array $finishLine {
        get => self::toLine($this->lines['coordinates'][\count($this->lines['coordinates']) - 1]);
    }

    /** @var list<array{type: 'LineString', coordinates: list<array{float, float}>}> */
    public array $intermediateLines {
        get => array_map(self::toLine(...), \array_slice($this->lines['coordinates'], offset: 1, length: -1));
    }

    /** @param array{type: 'MultiLineString', coordinates: list<list<array{float, float}>>} $lines */
    public function __construct(string $name, array $lines, CourseDirection $direction)
    {
        $this->id = new UuidV7();
        $this->name = $name;
        $this->lines = $lines;
        $this->direction = $direction;
    }

    public function rename(string $name): void
    {
        $this->name = $name;
    }

    /**
     * The times of the sessions must then be computed again (App\Course\CourseWriter).
     *
     * @param array{type: 'MultiLineString', coordinates: list<list<array{float, float}>>} $lines
     */
    public function moveLines(array $lines): void
    {
        $this->lines = $lines;
    }

    /** The times of the sessions must then be computed again (App\Course\CourseWriter). */
    public function changeDirection(CourseDirection $direction): void
    {
        $this->direction = $direction;
    }

    /**
     * @param list<array{float, float}> $points
     *
     * @return array{type: 'LineString', coordinates: list<array{float, float}>}
     */
    private static function toLine(array $points): array
    {
        return ['type' => 'LineString', 'coordinates' => $points];
    }
}
