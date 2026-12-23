<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\ApiResource\MeDetail;
use App\Tests\Support\ClubTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;
use PHPUnit\Framework\Attributes\TestWith;
use Symfony\Component\Uid\Uuid;

#[CoversNothing]
final class MeClubTest extends ClubTestCase
{
    public function testASailorJoinsAClub(): void
    {
        static::assertNull($this->send('GET')->toArray()['club'] ?? null);

        $profile = $this->join($this->clubId)->toArray();

        static::assertResponseIsSuccessful();
        static::assertMatchesResourceItemJsonSchema(MeDetail::class);
        static::assertSame('/api/me', $profile['@id'] ?? null);
        static::assertSame('Camille', $profile['nickname'] ?? null);
        static::assertSame($this->clubId, $this->ownClub());
        static::assertJsonContains(['club' => ['id' => $this->clubId, 'name' => self::CLUB_NAME]]);
    }

    public function testAnotherClubReplacesTheFormerOne(): void
    {
        $other = $this->createClub();
        $this->join($this->clubId);
        $this->join($other);
        $this->join($other);

        static::assertSame($other, $this->ownClub());
        static::assertSame(0, $this->club($this->clubId)->toArray()['members'] ?? null);
        static::assertSame(1, $this->club($other)->toArray()['members'] ?? null);
    }

    public function testASailorLeavesTheirClub(): void
    {
        $this->join($this->clubId);

        // The second time, there is no club to leave.
        for ($time = 1; $time <= 2; ++$time) {
            $this->leave();
            static::assertResponseStatusCodeSame(204);
            static::assertNull($this->ownClub());
        }
    }

    public function testTheNicknameChangesWithoutTheClub(): void
    {
        $this->join($this->clubId);

        $profile = $this->send('PATCH', 'Embruns')->toArray();

        static::assertSame('Embruns', $profile['nickname'] ?? null);
        static::assertSame($this->clubId, $this->ownClub());
    }

    public function testAnUnknownClubIsRefusedInFrench(): void
    {
        $this->join($this->clubId);

        $this->join(Uuid::v7()->toRfc4122());

        static::assertResponseStatusCodeSame(422);
        static::assertJsonContains([
            'violations' => [['propertyPath' => 'club', 'message' => 'Ce club n’existe plus.']],
        ]);
        static::assertSame($this->clubId, $this->ownClub());
    }

    #[TestWith([''])]
    #[TestWith(['not-a-uuid'])]
    public function testAnInvalidIdentifierIsRefused(string $id): void
    {
        $this->join($id);

        static::assertResponseStatusCodeSame(422);
    }

    public function testAPersonWithoutAProfileHasNoClub(): void
    {
        $this->join($this->clubId, 'nobody');
        static::assertResponseStatusCodeSame(404);

        $this->leave('nobody');
        static::assertResponseStatusCodeSame(404);
    }

    private function ownClub(): ?string
    {
        /** @var array{club: array{id: string, name: string}|null} $profile */
        $profile = $this->send('GET')->toArray();

        return $profile['club']['id'] ?? null;
    }
}
