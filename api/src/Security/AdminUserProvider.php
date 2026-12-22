<?php

declare(strict_types=1);

namespace App\Security;

use App\Entity\Admin;
use App\Repository\AdminRepository;
use Symfony\Component\Security\Core\Exception\UnsupportedUserException;
use Symfony\Component\Security\Core\Exception\UserNotFoundException;
use Symfony\Component\Security\Core\User\AttributesBasedUserProviderInterface;
use Symfony\Component\Security\Core\User\UserInterface;

/**
 * Accepts every account of Coupée with a verified email, and reads the access of this email at each request. A person
 * without the access isn't an error: they see the refusal page, and can log out of Coupée from it.
 *
 * @implements AttributesBasedUserProviderInterface<AdminUser>
 */
final readonly class AdminUserProvider implements AttributesBasedUserProviderInterface
{
    public function __construct(
        private AdminRepository $admins,
    ) {}

    /** @param array<array-key, mixed> $attributes the claims of Coupée */
    #[\Override]
    public function loadUserByIdentifier(string $identifier, array $attributes = []): AdminUser
    {
        // The email gives the access: a person who hasn't proved that it is theirs could take the one of an admin.
        if (true !== ($attributes['email_verified'] ?? null)) {
            throw new UserNotFoundException('Coupée has not verified the email.');
        }

        return $this->load($identifier);
    }

    #[\Override]
    public function refreshUser(UserInterface $user): AdminUser
    {
        if (!$user instanceof AdminUser) {
            throw new UnsupportedUserException(\sprintf('Instances of "%s" are not supported.', $user::class));
        }

        return $this->load($user->getUserIdentifier());
    }

    #[\Override]
    public function supportsClass(string $class): bool
    {
        return AdminUser::class === $class;
    }

    private function load(string $email): AdminUser
    {
        $email = Admin::canonicalize($email);
        if ('' === $email) {
            throw new UserNotFoundException();
        }

        return new AdminUser($email, null !== $this->admins->findOneByEmail($email));
    }
}
