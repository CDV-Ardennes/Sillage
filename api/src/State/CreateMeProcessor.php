<?php

declare(strict_types=1);

namespace App\State;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProcessorInterface;
use App\ApiResource\MeCreation;
use App\ApiResource\MeDetail;
use App\Entity\User;

/** @implements ProcessorInterface<MeCreation, MeDetail> */
final readonly class CreateMeProcessor implements ProcessorInterface
{
    public function __construct(
        private CurrentUser $currentUser,
        private ProfileWriter $writer,
    ) {}

    #[\Override]
    public function process(mixed $data, Operation $operation, array $uriVariables = [], array $context = []): MeDetail
    {
        if (null !== $this->currentUser->find()) {
            throw ProfileWriter::alreadyExists();
        }

        return $this->writer->save(new User($this->currentUser->subject(), $data->nickname));
    }
}
