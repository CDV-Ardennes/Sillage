<?php

declare(strict_types=1);

namespace App\ApiResource;

use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Get;
use App\Entity\User;
use App\State\MeProvider;
use Symfony\Component\ObjectMapper\Attribute\Map;
use Symfony\Component\Uid\Uuid;

/** The profile of the person who sends the request. 404 until they have chosen a nickname. */
#[ApiResource(shortName: 'Me', operations: [new Get(uriTemplate: '/me', provider: MeProvider::class)])]
#[Map(source: User::class)]
final readonly class MeDetail
{
    public function __construct(
        public Uuid $id,
        public string $nickname,
    ) {}
}
