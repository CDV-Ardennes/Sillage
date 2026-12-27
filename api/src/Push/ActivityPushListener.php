<?php

declare(strict_types=1);

namespace App\Push;

use Psr\Log\LoggerInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpKernel\Event\TerminateEvent;

/**
 * Sends the notifications once Garmin has its answer (ADR 0033). The counts are in the request, not in a service: the
 * worker of FrankenPHP keeps its services from one request to the next.
 */
#[AsEventListener]
final readonly class ActivityPushListener
{
    /** The attribute of the request that has the new activities, as ActivityPush::send() takes them. */
    public const string ATTRIBUTE = '_new_garmin_activities';

    public function __construct(
        private ActivityPush $push,
        #[Autowire(service: 'garmin.logger')]
        private LoggerInterface $logger,
    ) {}

    public function __invoke(TerminateEvent $event): void
    {
        /** @var array<string, positive-int> $counts */
        $counts = $event->getRequest()->attributes->get(self::ATTRIBUTE, []);
        if ([] === $counts) {
            return;
        }

        try {
            $this->push->send($counts);
        } catch (\Throwable $exception) {
            // An exception would stop the worker. The activities are saved: the app shows them anyway.
            $this->logger->error('The notifications of new activities were not sent: {reason}', [
                'reason' => $exception instanceof ExpoUnavailableException
                    ? $exception->getMessage()
                    : $exception::class,
            ]);
        }
    }
}
