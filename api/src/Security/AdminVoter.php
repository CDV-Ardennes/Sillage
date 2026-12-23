<?php

declare(strict_types=1);

namespace App\Security;

use App\Entity\Admin;
use Symfony\Component\Security\Core\Authentication\Token\TokenInterface;
use Symfony\Component\Security\Core\Authorization\Voter\Vote;
use Symfony\Component\Security\Core\Authorization\Voter\Voter;

/**
 * Admins can't remove their own access, so that there is always an admin left (ADR 0024).
 *
 * @extends Voter<string, Admin>
 */
final class AdminVoter extends Voter
{
    public const string DELETE = 'ADMIN_DELETE';

    #[\Override]
    protected function supports(string $attribute, mixed $subject): bool
    {
        return self::DELETE === $attribute && $subject instanceof Admin;
    }

    #[\Override]
    protected function voteOnAttribute(
        string $attribute,
        mixed $subject,
        #[\SensitiveParameter]
        TokenInterface $token,
        ?Vote $vote = null,
    ): bool {
        return (
            \in_array(AdminUser::ROLE, $token->getRoleNames(), strict: true)
            && $subject->email !== $token->getUserIdentifier()
        );
    }
}
