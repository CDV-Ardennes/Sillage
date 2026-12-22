<?php

declare(strict_types=1);

namespace App\Validator;

use Symfony\Component\Validator\Constraint;

/**
 * The GPS points of a session: each one valid, in time order. One constraint for the whole list, because a session has
 * thousands of points.
 */
#[\Attribute(\Attribute::TARGET_PROPERTY | \Attribute::TARGET_PARAMETER)]
final class Fixes extends Constraint
{
    public const string INVALID_ERROR = '6f0f3b54-2f5a-4c0e-9a53-6d0a8f1f7f0e';
    public const string ORDER_ERROR = 'b0a7a1d3-0a57-4f0b-8f43-51a3d6f1c9a2';
    public const string INVALID_MESSAGE = 'A GPS point of the session is not valid.';
    public const string ORDER_MESSAGE = 'The GPS points of the session must be in time order.';

    /** More than a day, with one point per second. */
    public const int MAX_COUNT = 100_000;

    /** What the documentation says of the list. */
    public const array SCHEMA = [
        'type' => 'array',
        'minItems' => 1,
        'maxItems' => self::MAX_COUNT,
        'items' => [
            'type' => 'object',
            'required' => ['time', 'latitude', 'longitude', 'speed'],
            'properties' => [
                'time' => ['type' => 'integer', 'description' => 'Milliseconds since 1970, UTC.'],
                'latitude' => ['type' => 'number', 'minimum' => -90, 'maximum' => 90],
                'longitude' => ['type' => 'number', 'minimum' => -180, 'maximum' => 180],
                'speed' => ['type' => 'number', 'minimum' => 0, 'description' => 'Doppler speed in m/s.'],
                'accuracy' => [
                    'type' => ['number', 'null'],
                    'minimum' => 0,
                    'description' => 'Horizontal accuracy in meters, null when it is unknown.',
                ],
            ],
        ],
    ];

    protected const array ERROR_NAMES = [
        self::INVALID_ERROR => 'INVALID_ERROR',
        self::ORDER_ERROR => 'ORDER_ERROR',
    ];
}
