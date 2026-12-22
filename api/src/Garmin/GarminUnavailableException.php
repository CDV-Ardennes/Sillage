<?php

declare(strict_types=1);

namespace App\Garmin;

use Symfony\Component\HttpKernel\Exception\ServiceUnavailableHttpException;

/** Garmin doesn't answer, or answers something unexpected. Trying again later can work. */
final class GarminUnavailableException extends ServiceUnavailableHttpException
{
    public function __construct(string $message, ?\Throwable $previous = null)
    {
        parent::__construct(null, $message, $previous);
    }
}
