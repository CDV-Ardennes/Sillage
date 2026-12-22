<?php

declare(strict_types=1);

namespace App\Tests\Unit\Entity;

use App\Entity\BoatType;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

#[CoversClass(BoatType::class)]
final class BoatTypeTest extends TestCase
{
    /** The attributes need a constant, so a new type must be added to it by hand. */
    public function testEveryTypeExceptOtherHasRankings(): void
    {
        $codes = array_column(BoatType::cases(), 'value');

        static::assertSame([...BoatType::RANKED, BoatType::Other->value], $codes);
    }
}
