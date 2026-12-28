<?php

declare(strict_types=1);

namespace App\Controller;

use App\Site\PublicPage;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

/** The landing page: what Sillage does, who it is free for, and how to install it (ADR 0030). */
final readonly class LandingController
{
    private const string APP_URL = 'https://play.google.com/store/apps/details?id=fr.cdvardennes.sillage';

    public function __construct(
        private PublicPage $page,
    ) {}

    #[Route('/', name: 'landing', methods: ['GET'])]
    public function __invoke(): Response
    {
        return $this->page->render('site/landing.html.twig', ['app_url' => self::APP_URL]);
    }
}
