<?php

declare(strict_types=1);

namespace App\State;

use ApiPlatform\Validator\Exception\ValidationException;
use App\ApiResource\MeDetail;
use App\Entity\User;
use App\Validator\UniqueNickname;
use Doctrine\DBAL\Exception\UniqueConstraintViolationException;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;
use Symfony\Component\ObjectMapper\ObjectMapperInterface;
use Symfony\Component\Validator\ConstraintViolation;
use Symfony\Component\Validator\ConstraintViolationList;
use Symfony\Contracts\Translation\TranslatorInterface;

/** Saves a profile. Two requests can pass the validation at the same time: the database then decides. */
final readonly class ProfileWriter
{
    public function __construct(
        private EntityManagerInterface $entityManager,
        private ObjectMapperInterface $objectMapper,
        private TranslatorInterface $translator,
    ) {}

    public function save(User $user): MeDetail
    {
        try {
            $this->entityManager->persist($user);
            $this->entityManager->flush();
        } catch (UniqueConstraintViolationException $exception) {
            if (str_contains($exception->getMessage(), User::UNIQUE_SUBJECT)) {
                throw self::alreadyExists($exception);
            }

            throw $this->nicknameTaken($user->nickname, $exception);
        }

        return $this->objectMapper->map($user, MeDetail::class);
    }

    public static function alreadyExists(?\Throwable $previous = null): ConflictHttpException
    {
        return new ConflictHttpException('This person already has a profile.', $previous);
    }

    private function nicknameTaken(string $nickname, \Throwable $previous): ValidationException
    {
        return new ValidationException(new ConstraintViolationList([
            new ConstraintViolation(
                $this->translator->trans(UniqueNickname::MESSAGE, domain: 'validators'),
                UniqueNickname::MESSAGE,
                [],
                null,
                'nickname',
                $nickname,
                code: UniqueNickname::NOT_UNIQUE_ERROR,
            ),
        ]), previous: $previous);
    }
}
