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

        /** @var array{array{type: 'LineString', coordinates: list<array{float, float}>}, array{type: 'LineString', coordinates: list<array{float, float}>}} $value App\Entity\Course gives this shape */
        $error = $this->findError($value[0], $value[1]);
        if (null !== $error) {
            $this->context->buildViolation($error[0])->setCode($error[1])->addViolation();
        }
    }

    /**
     * @param array{type: 'LineString', coordinates: list<array{float, float}>} $start
     * @param array{type: 'LineString', coordinates: list<array{float, float}>} $finish
     *
     * @return array{string, string}|null the message and the code
     */
    private function findError(array $start, array $finish): ?array
    {
        foreach ([$start['coordinates'], $finish['coordinates']] as $points) {
            if (2 !== \count($points) || $points[0] === $points[1]) {
                return [CourseLines::POINTS_MESSAGE, CourseLines::POINTS_ERROR];
            }

            if (array_any($points, static fn(array $point): bool => abs($point[0]) > 180 || abs($point[1]) > 90)) {
                return [CourseLines::OUT_OF_RANGE_MESSAGE, CourseLines::OUT_OF_RANGE_ERROR];
            }
        }

        return (
            $this->courses->areCrossing($start, $finish)
                ? [CourseLines::CROSSING_MESSAGE, CourseLines::CROSSING_ERROR]
                : null
        );
    }
}
