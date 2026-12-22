<?php

declare(strict_types=1);

namespace App\Validator;

use App\Entity\User;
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
        // The admin validates the profile of a sailor. The API validates a DTO, for the person who sends the request.
        $validated = $this->context->getObject();
        $subject = $validated instanceof User ? $validated->coupeeSubject : $this->currentUser->subject();
        // The case of a nickname can change.
        if (null === $owner || $owner->coupeeSubject === $subject) {
            return;
        }

        $this->context
            ->buildViolation(UniqueNickname::MESSAGE)
            ->setCode(UniqueNickname::NOT_UNIQUE_ERROR)
            ->addViolation();
    }
}
