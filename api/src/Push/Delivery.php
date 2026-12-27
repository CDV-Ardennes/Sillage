<?php

declare(strict_types=1);

namespace App\Push;

use App\Garmin\Payload;

/** What Expo says of one notification: a ticket when it takes it, then a receipt once Google has answered. */
final readonly class Delivery
{
    private const string UNKNOWN_ERROR = 'unknown';

    private function __construct(
        /** The id of the receipt. Null after an error. */
        public ?string $ticketId,
        /** The code of the error, such as "InvalidCredentials". */
        public ?string $error,
    ) {}

    /** The message of an error can contain the token of the phone: only its code is kept. */
    public static function fromPayload(Payload $payload): self
    {
        return 'ok' === $payload->string('status')
            ? new self($payload->string('id'), null)
            : new self(null, $payload->object('details')->string('error') ?? self::UNKNOWN_ERROR);
    }

    /** The app is no longer on this phone, or no longer wants the notifications. */
    public function isDeviceGone(): bool
    {
        return 'DeviceNotRegistered' === $this->error;
    }
}
