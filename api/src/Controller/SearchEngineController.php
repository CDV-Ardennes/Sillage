<?php

declare(strict_types=1);

namespace App\Controller;

use App\Site\PublicPage;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

/** What the search engines and the AI assistants read (ADR 0030). These files have absolute addresses. */
final readonly class SearchEngineController
{
    /** The routes of the public pages. A page that must not be indexed isn't here, and sends "noindex". */
    private const array SITEMAP = ['landing', 'contact', 'legal_notice', 'legal_terms', 'legal_privacy'];

    private const string TEXT = 'text/plain; charset=UTF-8';

    public function __construct(
        private PublicPage $page,
    ) {}

    #[Route('/robots.txt', name: 'robots', methods: ['GET'])]
    public function robots(): Response
    {
        return $this->page->render('site/robots.txt.twig', headers: ['Content-Type' => self::TEXT]);
    }

    #[Route('/sitemap.xml', name: 'sitemap', methods: ['GET'])]
    public function sitemap(): Response
    {
        return $this->page->render(
            'site/sitemap.xml.twig',
            ['routes' => self::SITEMAP],
            headers: [
                'Content-Type' => 'application/xml; charset=UTF-8',
            ],
        );
    }

    /** https://llmstxt.org */
    #[Route('/llms.txt', name: 'llms', methods: ['GET'])]
    public function llms(): Response
    {
        return $this->page->render(
            'site/llms.txt.twig',
            ['app_url' => LandingController::APP_URL, 'features' => LandingController::FEATURES],
            headers: ['Content-Type' => self::TEXT],
        );
    }
}
