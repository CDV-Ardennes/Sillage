<?php

declare(strict_types=1);

namespace App\Controller;

use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Twig\Environment;

/**
 * The legal pages, readable without login (ADR 0030). Their texts are in the templates. The mobile app and Google Play
 * have links to these addresses: don't change them.
 */
final readonly class LegalController
{
    /** The browser refuses any script, and anything from another site: the privacy policy says that there is none. */
    private const string CONTENT_SECURITY_POLICY = "default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

    public function __construct(
        private Environment $twig,
    ) {}

    #[Route('/mentions-legales', name: 'legal_notice', methods: ['GET'])]
    public function notice(): Response
    {
        return $this->render('legal/notice.html.twig');
    }

    #[Route('/conditions-utilisation', name: 'legal_terms', methods: ['GET'])]
    public function terms(): Response
    {
        return $this->render('legal/terms.html.twig');
    }

    #[Route('/confidentialite', name: 'legal_privacy', methods: ['GET'])]
    public function privacy(): Response
    {
        return $this->render('legal/privacy.html.twig');
    }

    private function render(string $template): Response
    {
        return new Response($this->twig->render($template), headers: [
            'Cache-Control' => 'public, max-age=3600',
            'Content-Security-Policy' => self::CONTENT_SECURITY_POLICY,
        ]);
    }
}
