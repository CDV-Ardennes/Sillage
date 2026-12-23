<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\ApiResource\ClubDetail;
use App\ApiResource\ClubListItem;
use App\DataFixtures\ClubFixtures;
use App\Entity\Club;
use App\Entity\ClubLogo;
use App\Tests\Support\ClubTestCase;
use App\Tests\Support\FakeOidcProvider;
use PHPUnit\Framework\Attributes\CoversNothing;
use PHPUnit\Framework\Attributes\TestWith;
use Symfony\Component\Uid\Uuid;

#[CoversNothing]
final class ClubTest extends ClubTestCase
{
    public function testTheCollectionHasEveryClubWithItsPoint(): void
    {
        $response = static::createClient()->request('GET', '/api/clubs', [
            'auth_bearer' => FakeOidcProvider::accessToken(self::CAMILLE),
        ]);

        static::assertResponseIsSuccessful();
        static::assertMatchesResourceCollectionJsonSchema(ClubListItem::class);
        /** @var array{member: list<array<string, mixed>>} $collection */
        $collection = $response->toArray();
        static::assertSame(
            [ClubFixtures::BAIRON, ClubFixtures::BREST, self::CLUB_NAME, ClubFixtures::MAZURES],
            array_column($collection['member'], 'name'),
        );
        // Neither the logo nor the number of members.
        static::assertSame(
            [
                '@id' => '/api/clubs/' . $this->clubId,
                '@type' => 'Club',
                'id' => $this->clubId,
                'name' => self::CLUB_NAME,
                'town' => 'Givet',
                'location' => ['type' => 'Point', 'coordinates' => [4.8237, 50.1364]],
            ],
            $collection['member'][2],
        );
    }

    public function testAClubHasItsNumberOfMembers(): void
    {
        $this->join($this->clubId);
        $this->join($this->clubId, self::DOMINIQUE);

        $club = $this->club($this->clubId)->toArray();

        static::assertMatchesResourceItemJsonSchema(ClubDetail::class);
        static::assertSame(
            [
                '@context' => '/api/contexts/Club',
                '@id' => '/api/clubs/' . $this->clubId,
                '@type' => 'Club',
                'id' => $this->clubId,
                'name' => self::CLUB_NAME,
                'town' => 'Givet',
                'location' => ['type' => 'Point', 'coordinates' => [4.8237, 50.1364]],
                'logo' => null,
                'members' => 2,
            ],
            $club,
        );
    }

    public function testTheLogoIsPublicAndItsAddressChangesWithIt(): void
    {
        $this->changeLogo(new ClubLogo('first', 'image/png'));
        $former = $this->logo();

        static::createClient()->request('GET', $former);
        static::assertResponseIsSuccessful();
        static::assertResponseHeaderSame('content-type', 'image/png');
        static::assertResponseHeaderSame('x-content-type-options', 'nosniff');
        static::assertResponseHeaderSame('cache-control', 'immutable, max-age=31536000, public');
        static::assertResponseNotHasHeader('set-cookie');

        $this->changeLogo(new ClubLogo('second', 'image/webp'));
        $current = $this->logo();

        static::assertNotSame($former, $current);
        static::assertSame('second', static::createClient()->request('GET', $current)->getContent());
        static::assertResponseHeaderSame('content-type', 'image/webp');
        static::createClient()->request('GET', $former);
        static::assertResponseStatusCodeSame(404);
    }

    #[TestWith(['/api/clubs'])]
    #[TestWith(['/api/clubs/019b0000-0000-7000-8000-000000000000'])]
    public function testATokenIsNeeded(string $path): void
    {
        static::createClient()->request('GET', $path);

        static::assertResponseStatusCodeSame(401);
    }

    public function testAnUnknownClubIsNotFound(): void
    {
        $this->club(Uuid::v7()->toRfc4122());

        static::assertResponseStatusCodeSame(404);
    }

    private function changeLogo(ClubLogo $logo): void
    {
        $entityManager = self::entityManager();
        $entityManager->find(Club::class, $this->clubId)?->changeLogo($logo);
        $entityManager->flush();
    }

    private function logo(): string
    {
        /** @var array{logo: string} $club */
        $club = $this->club($this->clubId)->toArray();

        return $club['logo'];
    }
}
