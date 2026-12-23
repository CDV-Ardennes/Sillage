<?php

declare(strict_types=1);

namespace App\Tests\Support;

use App\Entity\Club;
use Symfony\Contracts\HttpClient\ResponseInterface;

/** Sends requests to /api/clubs and /api/me/club. Each test has a club of its own, without a member. */
abstract class ClubTestCase extends CourseTestCase
{
    protected const string CLUB_NAME = 'Club of the tests';

    protected string $clubId;

    #[\Override]
    protected function setUp(): void
    {
        parent::setUp();
        $this->clubId = $this->createClub();
    }

    #[\Override]
    protected function tearDown(): void
    {
        $entityManager = self::entityManager();
        foreach ($entityManager->getRepository(Club::class)->findBy(['name' => self::CLUB_NAME]) as $club) {
            $entityManager->remove($club);
        }

        $entityManager->flush();
        parent::tearDown();
    }

    protected function createClub(): string
    {
        $club = new Club(self::CLUB_NAME, 'Givet', ['type' => 'Point', 'coordinates' => [4.8237, 50.1364]]);
        $entityManager = self::entityManager();
        $entityManager->persist($club);
        $entityManager->flush();

        return $club->id->toRfc4122();
    }

    protected function club(string $id, string $subject = self::CAMILLE): ResponseInterface
    {
        return static::createClient()->request('GET', '/api/clubs/' . $id, [
            'auth_bearer' => FakeOidcProvider::accessToken($subject),
        ]);
    }

    protected function join(string $id, string $subject = self::CAMILLE): ResponseInterface
    {
        return static::createClient()->request('PUT', '/api/me/club', [
            'auth_bearer' => FakeOidcProvider::accessToken($subject),
            'headers' => ['Content-Type' => 'application/ld+json'],
            'json' => ['club' => $id],
        ]);
    }

    protected function leave(string $subject = self::CAMILLE): ResponseInterface
    {
        return static::createClient()->request('DELETE', '/api/me/club', [
            'auth_bearer' => FakeOidcProvider::accessToken($subject),
        ]);
    }
}
