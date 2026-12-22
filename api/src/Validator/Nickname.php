<?php

declare(strict_types=1);

namespace App\Validator;

use Symfony\Component\Validator\Constraints as Assert;

/** The rules of a nickname. The first violation is enough: the mobile app shows one message. */
#[\Attribute(\Attribute::TARGET_PROPERTY)]
final class Nickname extends Assert\Compound
{
    #[\Override]
    protected function getConstraints(array $options): array
    {
        return [
            new Assert\Sequentially([
                new Assert\NotBlank(),
                new Assert\Length(min: 3, max: 24),
                new Assert\Regex(
                    // Latin letters only: some letters of other alphabets look the same, and could copy a nickname.
                    pattern: '/^[\p{Latin}0-9 _-]+$/uD',
                    message: 'A nickname only has letters, digits, spaces, "-" and "_".',
                ),
                new UniqueNickname(),
            ]),
        ];
    }
}
