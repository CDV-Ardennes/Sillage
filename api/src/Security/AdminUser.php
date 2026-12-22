<?php

declare(strict_types=1);

namespace App\Security;

use Symfony\Component\Security\Core\User\UserInterface;

/**
 * A person who logged in to the admin with Coupée (ADR 0024). They may have no profile, or no access: they then see the
 * refusal page. When the access changes, the roles change too, and Symfony ends the session.
 */
final readonly class AdminUser implements UserInterface
{
    public const string ROLE = 'ROLE_ADMIN';

    /** @param non-empty-string $subject the "sub" claim of Coupée */
    public function __construct(
        private string $subject,
        private bool $isAdmin,
    ) {}

    #[\Override]
    public function getUserIdentifier(): string
    {
        return $this->subject;
    }

    /** @return list<string> */
    #[\Override]
    public function getRoles(): array
    {
        return $this->isAdmin ? ['ROLE_USER', self::ROLE] : ['ROLE_USER'];
    }
}
