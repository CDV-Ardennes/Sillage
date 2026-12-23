<?php

declare(strict_types=1);

namespace App\Validator;

use App\Repository\CourseRepository;
use Symfony\Component\Validator\Constraint;
use Symfony\Component\Validator\ConstraintValidator;
use Symfony\Component\Validator\Exception\UnexpectedTypeException;
use Symfony\Component\Validator\Exception\UnexpectedValueException;

final class CourseLinesValidator extends ConstraintValidator
{
    public function __construct(
        private readonly CourseRepository $courses,
    ) {}

    #[\Override]
    public function validate(mixed $value, Constraint $constraint): void
    {
        if (!$constraint instanceof CourseLines) {
            throw new UnexpectedTypeException($constraint, CourseLines::class);
        }

        if (!\is_array($value)) {
            throw new UnexpectedValueException($value, 'array');
        }

        /** @var array{type: 'MultiLineString', coordinates: list<list<array{float, float}>>} $value App\Entity\Course gives this shape */
        $error = $this->findError($value);
        if (null !== $error) {
            $this->context->buildViolation($error[0])->setCode($error[1])->addViolation();
        }
    }

    /**
     * @param array{type: 'MultiLineString', coordinates: list<list<array{float, float}>>} $lines
     *
     * @return array{string, string}|null the message and the code
     */
    private function findError(array $lines): ?array
    {
        // With the start line and the finish line.
        if (\count($lines['coordinates']) > (CourseLines::MAX_INTERMEDIATE_LINES + 2)) {
            return [CourseLines::COUNT_MESSAGE, CourseLines::COUNT_ERROR];
        }

        foreach ($lines['coordinates'] as $points) {
            if (2 !== \count($points) || $points[0] === $points[1]) {
                return [CourseLines::POINTS_MESSAGE, CourseLines::POINTS_ERROR];
            }

            if (array_any($points, static fn(array $point): bool => abs($point[0]) > 180 || abs($point[1]) > 90)) {
                return [CourseLines::OUT_OF_RANGE_MESSAGE, CourseLines::OUT_OF_RANGE_ERROR];
            }
        }

        return (
            $this->courses->areCrossing($lines) ? [CourseLines::CROSSING_MESSAGE, CourseLines::CROSSING_ERROR] : null
        );
    }
}
