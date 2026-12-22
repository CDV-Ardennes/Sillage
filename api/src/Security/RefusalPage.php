<?php

declare(strict_types=1);

namespace App\Security;

use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Security\Core\Exception\AccessDeniedException;
use Symfony\Component\Security\Http\Authorization\AccessDeniedHandlerInterface;
use Twig\Environment;

/** What a person without the access sees on every page of the admin. The logout lets them use another account. */
final readonly class RefusalPage implements AccessDeniedHandlerInterface
{
    public function __construct(
        private Environment $twig,
    ) {}

    #[\Override]
    public function handle(Request $request, AccessDeniedException $accessDeniedException): Response
    {
        return new Response($this->twig->render('admin/refused.html.twig'), Response::HTTP_FORBIDDEN);
    }
}
