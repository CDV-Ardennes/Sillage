<?php

declare(strict_types=1);

namespace App\Security;

use App\Repository\UserRepository;
use Symfony\Component\Security\Core\Exception\UnsupportedUserException;
use Symfony\Component\Security\Core\Exception\UserNotFoundException;
use Symfony\Component\Security\Core\User\UserInterface;
use Symfony\Component\Security\Core\User\UserProviderInterface;

/**
 * Accepts every account of Coupée, and reads the access from the profile at each request. A person without a profile
 * isn't an error: they see the same refusal page as a sailor without the access, and can log out of Coupée from it.
 *
 * @implements UserProviderInterface<AdminUser>
 */
final readonly class AdminUserProvider implements UserProviderInterface
{
    public function __construct(
        private UserRepository $users,
    ) {}

    #[\Override]
    public function loadUserByIdentifier(string $identifier): AdminUser
    {
        if ('' === $identifier) {
            throw new UserNotFoundException();
        }

        return new AdminUser($identifier, $this->users->findOneByCoupeeSubject($identifier)->isAdmin ?? false);
    }

    #[\Override]
    public function refreshUser(UserInterface $user): AdminUser
    {
        if (!$user instanceof AdminUser) {
            throw new UnsupportedUserException(\sprintf('Instances of "%s" are not supported.', $user::class));
        }

        return $this->loadUserByIdentifier($user->getUserIdentifier());
    }

    #[\Override]
    public function supportsClass(string $class): bool
    {
        return AdminUser::class === $class;
    }
}
