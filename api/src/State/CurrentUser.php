<?php

declare(strict_types=1);

namespace App\State;

use App\Entity\User;
use App\Repository\UserRepository;
use Symfony\Bundle\SecurityBundle\Security;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/** The profile of the person who sent the request, found with the "sub" claim of the access token. */
final readonly class CurrentUser
{
    public function __construct(
        private Security $security,
        private UserRepository $users,
    ) {}

    public function subject(): string
    {
        return (
            $this->security->getUser()?->getUserIdentifier() ?? throw new \LogicException(
                'The route of a profile must need a token.',
            )
        );
    }

    /** Null until the person has chosen a nickname. */
    public function find(): ?User
    {
        return $this->users->findOneByCoupeeSubject($this->subject());
    }

    public function get(): User
    {
        return $this->find() ?? throw new NotFoundHttpException('This person has no profile yet.');
    }
}
