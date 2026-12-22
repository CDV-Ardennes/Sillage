<?php

declare(strict_types=1);

namespace App\Validator;

use App\Repository\UserRepository;
use App\State\CurrentUser;
use Symfony\Component\Validator\Constraint;
use Symfony\Component\Validator\ConstraintValidator;
use Symfony\Component\Validator\Exception\UnexpectedTypeException;
use Symfony\Component\Validator\Exception\UnexpectedValueException;

final class UniqueNicknameValidator extends ConstraintValidator
{
    public function __construct(
        private readonly UserRepository $users,
        private readonly CurrentUser $currentUser,
    ) {}

    #[\Override]
    public function validate(mixed $value, Constraint $constraint): void
    {
        if (!$constraint instanceof UniqueNickname) {
            throw new UnexpectedTypeException($constraint, UniqueNickname::class);
        }

        if (null === $value || '' === $value) {
            return;
        }

        if (!\is_string($value)) {
            throw new UnexpectedValueException($value, 'string');
        }

        $owner = $this->users->findOneByNickname($value);
        // Sailors can change the case of their own nickname.
        if (null === $owner || $owner->coupeeSubject === $this->currentUser->subject()) {
            return;
        }

        $this->context
            ->buildViolation(UniqueNickname::MESSAGE)
            ->setCode(UniqueNickname::NOT_UNIQUE_ERROR)
            ->addViolation();
    }
}
