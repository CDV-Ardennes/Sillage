<?php

declare(strict_types=1);

namespace App\Entity;

use App\Doctrine\GeoJsonLineStringType;
use App\Repository\CourseRepository;
use App\Validator\CourseLines;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Uid\Uuid;
use Symfony\Component\Uid\UuidV7;
use Symfony\Component\Validator\Constraints as Assert;

/** Two lines on the water, between which the sessions are timed (ADR 0025). */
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

    /** @var array{type: 'LineString', coordinates: list<array{float, float}>} GeoJSON line of two points, longitude first */
    #[ORM\Column(type: GeoJsonLineStringType::NAME)]
    public private(set) array $startLine;

    /** @var array{type: 'LineString', coordinates: list<array{float, float}>} */
    #[ORM\Column(type: GeoJsonLineStringType::NAME)]
    public private(set) array $finishLine;

    #[ORM\Column(length: 16)]
    public private(set) CourseDirection $direction;

    /**
     * The start line, then the finish line. The admin draws them together.
     *
     * @var list<array{type: 'LineString', coordinates: list<array{float, float}>}>
     */
    #[CourseLines]
    public array $lines {
        get => [$this->startLine, $this->finishLine];
    }

    /**
     * @param array{type: 'LineString', coordinates: list<array{float, float}>} $startLine
     * @param array{type: 'LineString', coordinates: list<array{float, float}>} $finishLine
     */
    public function __construct(string $name, array $startLine, array $finishLine, CourseDirection $direction)
    {
        $this->id = new UuidV7();
        $this->name = $name;
        $this->startLine = $startLine;
        $this->finishLine = $finishLine;
        $this->direction = $direction;
    }

    public function rename(string $name): void
    {
        $this->name = $name;
    }

    /**
     * The times of the sessions must then be computed again (App\Course\CourseWriter).
     *
     * @param array{type: 'LineString', coordinates: list<array{float, float}>} $startLine
     * @param array{type: 'LineString', coordinates: list<array{float, float}>} $finishLine
     */
    public function moveLines(array $startLine, array $finishLine): void
    {
        $this->startLine = $startLine;
        $this->finishLine = $finishLine;
    }

    /** The times of the sessions must then be computed again (App\Course\CourseWriter). */
    public function changeDirection(CourseDirection $direction): void
    {
        $this->direction = $direction;
    }
}
