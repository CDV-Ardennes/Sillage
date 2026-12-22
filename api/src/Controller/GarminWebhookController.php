<?php

declare(strict_types=1);

namespace App\Controller;

use App\Garmin\NotificationHandler;
use App\Garmin\NotificationReader;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Receives the notifications of Garmin (ADR 0028). Garmin doesn't sign them: the secret of the URL is their only proof.
 * Garmin sends a notification again after an error.
 */
final readonly class GarminWebhookController
{
    public function __construct(
        private NotificationReader $reader,
        private NotificationHandler $handler,
        #[\SensitiveParameter]
        #[Autowire(env: 'GARMIN_WEBHOOK_SECRET')]
        private string $secret,
    ) {}

    #[Route('/garmin/webhook/{secret}', name: 'garmin_webhook', methods: ['POST'])]
    public function __invoke(Request $request, #[\SensitiveParameter] string $secret): Response
    {
        if ('' === $this->secret || !hash_equals($this->secret, $secret)) {
            throw new NotFoundHttpException('Not Found');
        }

        try {
            $notification = $this->reader->read($request->getContent());
        } catch (\JsonException $exception) {
            throw new BadRequestHttpException('The notification is not JSON.', $exception);
        }

        $this->handler->handle($notification);

        return new Response();
    }
}
