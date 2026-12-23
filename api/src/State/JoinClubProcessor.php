<?php

declare(strict_types=1);

namespace App\State;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProcessorInterface;
use ApiPlatform\Validator\Exception\ValidationException;
use App\ApiResource\MeClubChange;
use App\ApiResource\MeDetail;
use App\Repository\ClubRepository;
use Symfony\Component\Uid\Uuid;
use Symfony\Component\Validator\ConstraintViolation;
use Symfony\Component\Validator\ConstraintViolationList;
use Symfony\Contracts\Translation\TranslatorInterface;

/** @implements ProcessorInterface<MeClubChange, MeDetail> */
final readonly class JoinClubProcessor implements ProcessorInterface
{
    private const string UNKNOWN_MESSAGE = 'This club no longer exists.';

    public function __construct(
        private CurrentUser $currentUser,
        private ClubRepository $clubs,
        private ProfileWriter $writer,
        private TranslatorInterface $translator,
    ) {}

    #[\Override]
    public function process(mixed $data, Operation $operation, array $uriVariables = [], array $context = []): MeDetail
    {
        $user = $this->currentUser->get();
        $user->join($this->clubs->find(Uuid::fromString($data->club)) ?? throw $this->unknownClub($data->club));

        return $this->writer->save($user);
    }

    /** An admin can delete a club while a sailor looks at it: the app shows this message as it is. */
    private function unknownClub(string $id): ValidationException
    {
        return new ValidationException(new ConstraintViolationList([
            new ConstraintViolation(
                $this->translator->trans(self::UNKNOWN_MESSAGE, domain: 'validators'),
                self::UNKNOWN_MESSAGE,
                [],
                null,
                'club',
                $id,
            ),
        ]));
    }
}
