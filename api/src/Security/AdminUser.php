<?php

declare(strict_types=1);

namespace App\Security;

use Symfony\Component\Security\Core\User\UserInterface;

/**
 * A person who logged in to the admin with Coupée (ADR 0024). Without the access, they see the refusal page. When the
 * access changes, the roles change too, and Symfony ends the session.
 */
final readonly class AdminUser implements UserInterface
{
    public const string ROLE = 'ROLE_ADMIN';

    /** @param non-empty-string $email in its canonical form (App\Entity\Admin) */
    public function __construct(
        private string $email,
        private bool $isAdmin,
    ) {}

    #[\Override]
    public function getUserIdentifier(): string
    {
        return $this->email;
    }

    /** @return list<string> */
    #[\Override]
    public function getRoles(): array
    {
        return $this->isAdmin ? ['ROLE_USER', self::ROLE] : ['ROLE_USER'];
    }
}
