<?php

declare(strict_types=1);

namespace App\ApiResource;

use App\Entity\Club;
use Symfony\Component\ObjectMapper\Attribute\Map;
use Symfony\Component\Uid\Uuid;

/** The club in the profile of the sailor. */
#[Map(source: Club::class)]
final readonly class MeClub
{
    public function __construct(
        public Uuid $id,
        public string $name,
    ) {}
}
