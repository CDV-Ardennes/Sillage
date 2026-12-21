<?php

declare(strict_types=1);

namespace App\Tests\Unit;

use App\Kernel;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

#[CoversClass(Kernel::class)]
final class KernelTest extends TestCase
{
    public function testBootsInTestEnvironment(): void
    {
        $kernel = new Kernel('test', false);
        $kernel->boot();

        static::assertSame('test', $kernel->getEnvironment());
        static::assertTrue($kernel->getContainer()->has('kernel'));

        $kernel->shutdown();
    }
}
