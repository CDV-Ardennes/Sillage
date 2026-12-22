<?php

declare(strict_types=1);

namespace App\Controller\Admin;

use App\Repository\UserRepository;
use App\Security\AdminUserProvider;
use Symfony\Bundle\SecurityBundle\Security;
use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Routing\Generator\UrlGeneratorInterface;

/**
 * Logs a sailor in to the admin without Coupée, whose client secret isn't in the repository (ADR 0024). The route exists
 * in the dev environment only.
 */
#[Route('/admin/_dev/connexion/{nickname}', name: 'admin_dev_login', methods: ['GET'], env: 'dev')]
final readonly class DevLoginController
{
    public function __construct(
        private UserRepository $users,
        private AdminUserProvider $adminUsers,
        private Security $security,
        private UrlGeneratorInterface $urls,
    ) {}

    public function __invoke(string $nickname): RedirectResponse
    {
        $user = $this->users->findOneByNickname($nickname) ?? throw new NotFoundHttpException();
        $this->security->login($this->adminUsers->loadUserByIdentifier($user->coupeeSubject), 'oidc_login', 'admin');

        return new RedirectResponse($this->urls->generate('admin'));
    }
}
