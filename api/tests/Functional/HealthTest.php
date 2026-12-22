<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Controller\HealthController;
use Doctrine\DBAL\Connection;
use Doctrine\DBAL\DriverManager;
use PHPUnit\Framework\Attributes\CoversClass;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

#[CoversClass(HealthController::class)]
final class HealthTest extends WebTestCase
{
    public function testItAnswersWithoutTokenWhenTheDatabaseAnswers(): void
    {
        static::createClient()->request('GET', '/healthz');

        static::assertResponseStatusCodeSame(200);
        static::assertResponseNotHasHeader('Set-Cookie');
    }

    public function testItIsUnavailableWhenTheDatabaseDoesNotAnswer(): void
    {
        $client = static::createClient();
        // Nothing listens on port 1: the connection fails at once.
        static::getContainer()->set(Connection::class, DriverManager::getConnection([
            'driver' => 'pdo_pgsql',
            'host' => '127.0.0.1',
            'port' => 1,
            'serverVersion' => '18',
        ]));

        $client->request('GET', '/healthz');

        static::assertResponseStatusCodeSame(503);
        static::assertResponseNotHasHeader('Set-Cookie');
    }
}
