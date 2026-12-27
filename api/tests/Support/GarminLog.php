<?php

declare(strict_types=1);

namespace App\Tests\Support;

use Psr\Log\AbstractLogger;

/** Keeps what the API logs about Garmin (config/services.yaml). */
final class GarminLog extends AbstractLogger
{
    /** @var list<string> */
    public static array $messages = [];

    /** @param array<array-key, mixed> $context */
    #[\Override]
    public function log(mixed $level, string|\Stringable $message, array $context = []): void
    {
        $values = [];
        /** @var array<array-key, scalar> $context */
        foreach ($context as $key => $value) {
            $values['{' . $key . '}'] = (string) $value;
        }

        self::$messages[] = strtr((string) $message, $values);
    }
}
