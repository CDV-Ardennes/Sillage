<?php

declare(strict_types=1);

namespace App\Controller;

use App\Site\PublicPage;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

/**
 * The legal pages, readable without login (ADR 0030). Their texts are in the templates. The mobile app and Google Play
 * have links to these addresses: don't change them.
 */
final readonly class LegalController
{
    public function __construct(
        private PublicPage $page,
    ) {}

    #[Route('/mentions-legales', name: 'legal_notice', methods: ['GET'])]
    public function notice(): Response
    {
        return $this->page->render('legal/notice.html.twig');
    }

    #[Route('/conditions-utilisation', name: 'legal_terms', methods: ['GET'])]
    public function terms(): Response
    {
        return $this->page->render('legal/terms.html.twig');
    }

    #[Route('/confidentialite', name: 'legal_privacy', methods: ['GET'])]
    public function privacy(): Response
    {
        return $this->page->render('legal/privacy.html.twig');
    }
}
