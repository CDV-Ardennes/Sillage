<?php

declare(strict_types=1);

namespace App\Site;

use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Event\ExceptionEvent;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Shows the 404 page of Sillage to a browser (ADR 0030). A template error404.html.twig would have no
 * Content-Security-Policy. The priority is after the errors of API Platform (-96) and before those of Symfony (-128).
 */
#[AsEventListener(priority: -100)]
final readonly class NotFoundListener
{
    public function __construct(
        private PublicPage $page,
    ) {}

    public function __invoke(ExceptionEvent $event): void
    {
        $request = $event->getRequest();
        if (
            !$event->isMainRequest()
            || !$event->getThrowable() instanceof NotFoundHttpException
            || !$request->isMethodCacheable()
            || 'html' !== $request->getPreferredFormat()
        ) {
            return;
        }

        // A page added later at this address must appear at once.
        $event->setResponse($this->page->render('site/not_found.html.twig', status: Response::HTTP_NOT_FOUND, headers: [
            'Cache-Control' => 'no-cache',
            'Vary' => 'Accept',
        ]));
    }
}
