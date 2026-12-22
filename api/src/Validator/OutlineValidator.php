<?php

declare(strict_types=1);

namespace App\Validator;

use App\Repository\RecordAreaRepository;
use Symfony\Component\Validator\Constraint;
use Symfony\Component\Validator\ConstraintValidator;
use Symfony\Component\Validator\Exception\UnexpectedTypeException;
use Symfony\Component\Validator\Exception\UnexpectedValueException;

final class OutlineValidator extends ConstraintValidator
{
    public function __construct(
        private readonly RecordAreaRepository $areas,
    ) {}

    #[\Override]
    public function validate(mixed $value, Constraint $constraint): void
    {
        if (!$constraint instanceof Outline) {
            throw new UnexpectedTypeException($constraint, Outline::class);
        }

        if (null === $value) {
            return;
        }

        if (!\is_array($value)) {
            throw new UnexpectedValueException($value, 'array');
        }

        /** @var array{type: 'Polygon', coordinates: list<list<array{float, float}>>} $value App\Admin\Form\OutlineType gives this shape */
        $error = $this->findError($value);
        if (null !== $error) {
            $this->context->buildViolation($error[0])->setCode($error[1])->addViolation();
        }
    }

    /**
     * @param array{type: 'Polygon', coordinates: list<list<array{float, float}>>} $polygon
     *
     * @return array{string, string}|null the message and the code
     */
    private function findError(array $polygon): ?array
    {
        if (1 !== \count($polygon['coordinates'])) {
            return [Outline::HOLE_MESSAGE, Outline::HOLE_ERROR];
        }

        $line = $polygon['coordinates'][0];
        if (\count($line) < 4 || $line[0] !== $line[\count($line) - 1]) {
            return [Outline::OPEN_MESSAGE, Outline::OPEN_ERROR];
        }

        if (array_any($line, static fn(array $position): bool => abs($position[0]) > 180 || abs($position[1]) > 90)) {
            return [Outline::OUT_OF_RANGE_MESSAGE, Outline::OUT_OF_RANGE_ERROR];
        }

        return $this->areas->isValidOutline($polygon) ? null : [Outline::CROSSING_MESSAGE, Outline::CROSSING_ERROR];
    }
}
