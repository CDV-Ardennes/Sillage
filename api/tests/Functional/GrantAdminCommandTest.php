<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Command\GrantAdminCommand;
use App\Entity\Admin;
use App\Tests\Support\AdminTestCase;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Bundle\FrameworkBundle\Console\Application;
use Symfony\Component\Console\Tester\CommandTester;

#[CoversClass(GrantAdminCommand::class)]
final class GrantAdminCommandTest extends AdminTestCase
{
    public function testItGivesTheAccessToAPersonWithoutAProfile(): void
    {
        static::assertSame(0, $this->execute(' Embruns@Example.com '));

        static::assertSame(1, $this->countAdmins(['email' => 'embruns@example.com']));
    }

    public function testAnAdminKeepsTheAccess(): void
    {
        static::assertSame(0, $this->execute('CAMILLE@example.com'));

        static::assertSame(1, $this->countAdmins());
    }

    #[DataProvider('invalidEmails')]
    public function testAnInvalidEmailIsRefused(string $email): void
    {
        static::assertSame(1, $this->execute($email));

        static::assertSame(1, $this->countAdmins());
    }

    /** @return iterable<string, array{string}> */
    public static function invalidEmails(): iterable
    {
        yield 'a nickname' => ['Dominique'];
        yield 'empty' => [' '];
    }

    /** @param array<string, string> $criteria */
    private function countAdmins(array $criteria = []): int
    {
        return self::entityManager()->getRepository(Admin::class)->count($criteria);
    }

    private function execute(string $email): int
    {
        $command = new Application($this->client->getKernel())->find('app:admin:grant');

        return new CommandTester($command)->execute(['email' => $email]);
    }
}
