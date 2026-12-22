<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Command\GrantAdminCommand;
use App\Tests\Support\AdminTestCase;
use PHPUnit\Framework\Attributes\CoversClass;
use Symfony\Bundle\FrameworkBundle\Console\Application;
use Symfony\Component\Console\Tester\CommandTester;

#[CoversClass(GrantAdminCommand::class)]
final class GrantAdminCommandTest extends AdminTestCase
{
    public function testItGivesTheAccess(): void
    {
        static::assertSame(0, $this->execute('dominique'));

        static::assertTrue(self::sailor(self::DOMINIQUE)->isAdmin);
    }

    public function testAnUnknownNicknameIsRefused(): void
    {
        static::assertSame(1, $this->execute('Embruns'));
    }

    private function execute(string $nickname): int
    {
        $command = new Application($this->client->getKernel())->find('app:admin:grant');

        return new CommandTester($command)->execute(['nickname' => $nickname]);
    }
}
