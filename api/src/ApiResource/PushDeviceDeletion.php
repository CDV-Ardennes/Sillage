<?php

declare(strict_types=1);

namespace App\ApiResource;

use ApiPlatform\Metadata\ApiProperty;
use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Delete;
use App\State\DeletePushDeviceProcessor;
use Symfony\Component\Uid\Uuid;

/** Ends the notifications on a phone (ADR 0033). 404 for an unknown phone, and for the one of another sailor. */
#[ApiResource(shortName: 'PushDevice', operations: [
    new Delete(uriTemplate: '/push_devices/{id}', read: false, processor: DeletePushDeviceProcessor::class),
])]
final readonly class PushDeviceDeletion
{
    public function __construct(
        #[ApiProperty(identifier: true)]
        public Uuid $id,
    ) {}
}
