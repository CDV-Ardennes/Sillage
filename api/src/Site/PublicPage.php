<?php

declare(strict_types=1);

namespace App\Site;

use Symfony\Component\HttpFoundation\Response;
use Twig\Environment;

/** Renders a page that anyone can read (ADR 0030). */
final readonly class PublicPage
{
    /** The browser refuses any script, and anything from another site: the privacy policy says that there is none. */
    private const string CONTENT_SECURITY_POLICY = "default-src 'none'; style-src 'self'; font-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

    public function __construct(
        private Environment $twig,
    ) {}

    /**
     * @param array<string, mixed>  $context
     * @param array<string, string> $headers replace the default ones
     */
    public function render(
        string $template,
        array $context = [],
        int $status = Response::HTTP_OK,
        array $headers = [],
    ): Response {
        return new Response($this->twig->render($template, $context), $status, [
            'Cache-Control' => 'public, max-age=3600',
            'Content-Security-Policy' => self::CONTENT_SECURITY_POLICY,
            ...$headers,
        ]);
    }
}
