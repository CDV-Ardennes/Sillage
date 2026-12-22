<?php

declare(strict_types=1);

namespace App\Tests\Support;

use ApiPlatform\Test\ApiTestCase;
use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Contracts\HttpClient\ResponseInterface;

/** Sends requests to /api/me. Each test starts without any profile. */
abstract class ProfileTestCase extends ApiTestCase
{
    protected const string CAMILLE = '5b0c5f0e-camille';
    protected const string DOMINIQUE = '7d1e6a1f-dominique';

    protected static ?bool $alwaysBootKernel = true;

    #[\Override]
    protected function setUp(): void
    {
        $entityManager = static::getContainer()->get(EntityManagerInterface::class);
        static::assertInstanceOf(EntityManagerInterface::class, $entityManager);
        $entityManager->createQueryBuilder()->delete(User::class, 'u')->getQuery()->execute();
    }

    protected function send(
        string $method,
        ?string $nickname = null,
        string $subject = self::CAMILLE,
    ): ResponseInterface {
        $options = ['auth_bearer' => FakeOidcProvider::accessToken($subject)];
        if (null !== $nickname) {
            $options['json'] = ['nickname' => $nickname];
            $options['headers'] = [
                'Content-Type' => 'PATCH' === $method ? 'application/merge-patch+json' : 'application/ld+json',
            ];
        }

        return static::createClient()->request($method, '/api/me', $options);
    }
}
