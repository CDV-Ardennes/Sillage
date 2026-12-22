<?php

declare(strict_types=1);

namespace App\Validator;

use Symfony\Component\Validator\Constraint;
use Symfony\Component\Validator\ConstraintValidator;
use Symfony\Component\Validator\Exception\UnexpectedTypeException;
use Symfony\Component\Validator\Exception\UnexpectedValueException;

final class FixesValidator extends ConstraintValidator
{
    /** The lowest and the highest value of each number of a point. */
    private const array BOUNDS = [
        'latitude' => [-90, 90],
        'longitude' => [-180, 180],
        'speed' => [0, \PHP_FLOAT_MAX],
        'accuracy' => [0, \PHP_FLOAT_MAX],
    ];

    #[\Override]
    public function validate(mixed $value, Constraint $constraint): void
    {
        if (!$constraint instanceof Fixes) {
            throw new UnexpectedTypeException($constraint, Fixes::class);
        }

        if (!\is_array($value)) {
            throw new UnexpectedValueException($value, 'array');
        }

        $previous = 0;
        /** @var array<array-key, scalar|null>|scalar|null $fix */
        foreach ($value as $fix) {
            $time = \is_array($fix) ? self::validTime($fix) : null;
            if (null === $time) {
                $this->violate(Fixes::INVALID_MESSAGE, Fixes::INVALID_ERROR);

                return;
            }

            if ($time <= $previous) {
                $this->violate(Fixes::ORDER_MESSAGE, Fixes::ORDER_ERROR);

                return;
            }

            $previous = $time;
        }
    }

    /**
     * The time of the point, null when the point isn't valid.
     *
     * @param array<array-key, scalar|null> $fix
     */
    private static function validTime(array $fix): ?int
    {
        // The only field that can be unknown.
        $fix['accuracy'] ??= 0;

        foreach (self::BOUNDS as $field => [$min, $max]) {
            $number = $fix[$field] ?? null;
            if (!\is_int($number) && !\is_float($number) || $number < $min || $number > $max) {
                return null;
            }
        }

        $time = $fix['time'] ?? null;

        return \is_int($time) && $time > 0 ? $time : null;
    }

    private function violate(string $message, string $code): void
    {
        $this->context->buildViolation($message)->setCode($code)->addViolation();
    }
}
