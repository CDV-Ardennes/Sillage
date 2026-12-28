<?php

declare(strict_types=1);

namespace App\Site;

use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpKernel\Event\ResponseEvent;

/**
 * Keeps the API and its documentation out of the search engines (ADR 0030). robots.txt doesn't block them: a robot must
 * read an answer to see its "noindex".
 */
#[AsEventListener]
final readonly class ApiNotIndexedListener
{
    public function __invoke(ResponseEvent $event): void
    {
        if (1 === preg_match('#^/api(/|$)#', $event->getRequest()->getPathInfo())) {
            $event->getResponse()->headers->set('X-Robots-Tag', 'noindex');
        }
    }
}
