<?php

declare(strict_types=1);

namespace App\Controller\Admin;

use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Twig\Environment;

/**
 * The page after a login that failed: an expired state, an error of Coupée... The reason is a text for developers, so
 * the page doesn't show it.
 */
#[Route('/admin/connexion/echec', name: 'admin_login_failed', methods: ['GET'])]
final readonly class LoginFailureController
{
    public function __construct(
        private Environment $twig,
    ) {}

    public function __invoke(): Response
    {
        return new Response($this->twig->render('admin/login_failed.html.twig'));
    }
}
