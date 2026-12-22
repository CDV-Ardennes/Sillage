<?php

declare(strict_types=1);

namespace App\State;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProcessorInterface;
use App\ApiResource\MeDetail;
use App\ApiResource\MeNicknameChange;

/** @implements ProcessorInterface<MeNicknameChange, MeDetail> */
final readonly class RenameMeProcessor implements ProcessorInterface
{
    public function __construct(
        private CurrentUser $currentUser,
        private ProfileWriter $writer,
    ) {}

    #[\Override]
    public function process(mixed $data, Operation $operation, array $uriVariables = [], array $context = []): MeDetail
    {
        $user = $this->currentUser->get();
        $user->rename($data->nickname);

        return $this->writer->save($user);
    }
}
