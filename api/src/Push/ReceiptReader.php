<?php

declare(strict_types=1);

namespace App\Push;

use App\Repository\PushDeviceRepository;

/** Reads what became of the last notification of each phone, once Google has answered to Expo (ADR 0033). */
final readonly class ReceiptReader
{
    public function __construct(
        private PushDeviceRepository $devices,
        private ExpoPush $expo,
        private DeliveryFollower $follower,
    ) {}

    /**
     * @return array<string, int> the number of failures by code. The phones that are gone aren't failures.
     *
     * @throws ExpoUnavailableException
     */
    public function read(): array
    {
        $failures = [];
        $tokens = $this->devices->findTokensByTicket();
        foreach (array_chunk(array_keys($tokens), ExpoPush::MAX_RECEIPTS) as $ticketIds) {
            foreach ($this->expo->receipts($ticketIds) as $ticketId => $delivery) {
                $this->follower->follow($tokens[$ticketId], $delivery);
                if (null !== $delivery->error && !$delivery->isDeviceGone()) {
                    $failures[$delivery->error] = ($failures[$delivery->error] ?? 0) + 1;
                }
            }
        }

        return $failures;
    }
}
