<?php

declare(strict_types=1);

namespace App\Garmin;

/** An object in the JSON of Garmin, or of Expo. Nothing in it is trusted: a value of another type reads as null. */
final readonly class Payload
{
    /** @param array<array-key, mixed> $values */
    private function __construct(
        private array $values,
    ) {}

    /** @throws \JsonException */
    public static function fromJson(string $json): self
    {
        /** @var array<array-key, mixed>|scalar|null $values */
        $values = json_decode($json, associative: true, flags: \JSON_THROW_ON_ERROR);

        return new self(\is_array($values) ? $values : []);
    }

    public function string(string $key): ?string
    {
        return \is_string($this->values[$key] ?? null) ? $this->values[$key] : null;
    }

    public function int(string $key): ?int
    {
        return \is_int($this->values[$key] ?? null) ? $this->values[$key] : null;
    }

    /** JSON writes a round number without decimals. */
    public function float(string $key): ?float
    {
        return \is_float($this->values[$key] ?? null) ? $this->values[$key] : $this->int($key);
    }

    public function object(string $key): self
    {
        return new self(\is_array($this->values[$key] ?? null) ? $this->values[$key] : []);
    }

    /** @return \Generator<int, self> */
    public function objects(string $key): \Generator
    {
        $list = $this->object($key)->values;
        foreach (array_filter($list, \is_array(...)) as $values) {
            yield new self($values);
        }
    }

    /** True when the string is one of the values. */
    public function contains(string $value): bool
    {
        return \in_array($value, $this->values, strict: true);
    }

    /** The names of the fields, for the logs: they tell nothing of the sailor. */
    public function fields(): string
    {
        return implode(', ', array_keys($this->values));
    }
}
