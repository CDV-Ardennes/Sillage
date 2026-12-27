<?php

declare(strict_types=1);

namespace App\ApiResource;

use ApiPlatform\Metadata\ApiProperty;
use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Link;
use ApiPlatform\Metadata\Put;
use App\State\RegisterPushDeviceProcessor;
use Symfony\Component\Validator\Constraints as Assert;

/**
 * The sailor wants the notifications of their new activities of Garmin on this phone (ADR 0033), under the UUID that the
 * phone made. Sending it again changes nothing. 404 when the UUID belongs to another sailor.
 */
#[ApiResource(shortName: 'PushDevice', operations: [
    new Put(
        uriTemplate: '/push_devices/{id}',
        uriVariables: ['id' => new Link(fromClass: PushDeviceDeletion::class, identifiers: ['id'])],
        // The token is never sent back.
        status: 204,
        output: false,
        read: false,
        processor: RegisterPushDeviceProcessor::class,
        map: false,
        collectDenormalizationErrors: true,
    ),
])]
final readonly class PushDeviceRegistration
{
    public function __construct(
        #[ApiProperty(description: 'The push token of the phone, given by Expo.')]
        #[Assert\NotBlank]
        #[Assert\Length(max: 255)]
        #[Assert\Regex('/^Expo(nent)?PushToken\[[^\[\]\s]+\]$/D')]
        #[\SensitiveParameter]
        public string $token,
    ) {}
}
