<?php

declare(strict_types=1);

namespace App\Controller;

use App\Site\PublicPage;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

/** The landing page: what Sillage does, who it is free for, and how to install it (ADR 0030). */
final readonly class LandingController
{
    /** The release "preview" of GitHub always has the current app, at an address that doesn't change (ADR 0008). */
    private const string APP_URL = 'https://github.com/CDV-Ardennes/Sillage/releases/download/preview/sillage.apk';

    public function __construct(
        private PublicPage $page,
    ) {}

    #[Route('/', name: 'landing', methods: ['GET'])]
    public function __invoke(): Response
    {
        return $this->page->render('site/landing.html.twig', ['app_url' => self::APP_URL]);
    }
}
