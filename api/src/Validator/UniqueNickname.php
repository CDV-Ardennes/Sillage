<?php

declare(strict_types=1);

namespace App\Validator;

use Symfony\Component\Validator\Constraint;

/** No other sailor has this nickname, whatever its case. */
#[\Attribute(\Attribute::TARGET_PROPERTY)]
final class UniqueNickname extends Constraint
{
    public const string NOT_UNIQUE_ERROR = '0c0a4b1e-6a0f-4a53-9d0e-0d4f4c6d8f1b';
    public const string MESSAGE = 'This nickname is already used.';

    protected const array ERROR_NAMES = [self::NOT_UNIQUE_ERROR => 'NOT_UNIQUE_ERROR'];
}
