<?php

declare(strict_types=1);

namespace App\State;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProcessorInterface;
use App\ApiResource\GarminLogin;
use App\Garmin\Connector;

/** @implements ProcessorInterface<mixed, GarminLogin> */
final readonly class StartGarminLoginProcessor implements ProcessorInterface
{
    public function __construct(
        private CurrentUser $currentUser,
        private Connector $connector,
    ) {}

    #[\Override]
    public function process(
        mixed $data,
        Operation $operation,
        array $uriVariables = [],
        array $context = [],
    ): GarminLogin {
        return new GarminLogin($this->connector->start($this->currentUser->get()));
    }
}
