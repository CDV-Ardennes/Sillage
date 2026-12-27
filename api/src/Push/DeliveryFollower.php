<?php

declare(strict_types=1);

namespace App\Push;

use App\Repository\PushDeviceRepository;
use Psr\Log\LoggerInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/** Keeps what Expo says of a notification, and forgets the phones that no longer get them (ADR 0033). */
final readonly class DeliveryFollower
{
    public function __construct(
        private PushDeviceRepository $devices,
        #[Autowire(service: 'garmin.logger')]
        private LoggerInterface $logger,
    ) {}

    public function follow(#[\SensitiveParameter] string $token, Delivery $delivery): void
    {
        if ($delivery->isDeviceGone()) {
            $this->devices->deleteToken($token);
            $this->logger->info('A phone no longer gets the notifications: it was deleted');

            return;
        }

        if (null !== $delivery->error) {
            $this->logger->error('A notification was not delivered: {error}', ['error' => $delivery->error]);
        }

        $this->devices->setTicket($token, $delivery->ticketId);
    }
}
