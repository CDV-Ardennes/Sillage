<?php

declare(strict_types=1);

namespace App\State;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProcessorInterface;
use App\ApiResource\GarminConnectionDetail;
use App\ApiResource\GarminLoginEnd;
use App\Garmin\Connector;

/** @implements ProcessorInterface<GarminLoginEnd, GarminConnectionDetail> */
final readonly class FinishGarminLoginProcessor implements ProcessorInterface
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
    ): GarminConnectionDetail {
        return GarminConnectionDetail::of($this->connector->finish(
            $this->currentUser->get(),
            $data->code,
            $data->state,
        ));
    }
}
