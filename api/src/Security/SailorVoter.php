<?php

declare(strict_types=1);

namespace App\Security;

use App\Entity\User;
use Symfony\Component\Security\Core\Authentication\Token\TokenInterface;
use Symfony\Component\Security\Core\Authorization\Voter\Vote;
use Symfony\Component\Security\Core\Authorization\Voter\Voter;

/**
 * What admins can't do on their own profile, so that there is always an admin left (ADR 0024).
 *
 * @extends Voter<string, User>
 */
final class SailorVoter extends Voter
{
    public const string DELETE = 'SAILOR_DELETE';
    public const string CHANGE_ACCESS = 'SAILOR_CHANGE_ACCESS';

    #[\Override]
    protected function supports(string $attribute, mixed $subject): bool
    {
        return \in_array($attribute, [self::DELETE, self::CHANGE_ACCESS], strict: true) && $subject instanceof User;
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
            && $subject->coupeeSubject !== $token->getUserIdentifier()
        );
    }
}
