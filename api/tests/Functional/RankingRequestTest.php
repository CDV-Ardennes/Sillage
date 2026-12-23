<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Tests\Support\FakeOidcProvider;
use App\Tests\Support\RankingTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;
use PHPUnit\Framework\Attributes\TestWith;
use Symfony\Component\Uid\Uuid;

#[CoversNothing]
final class RankingRequestTest extends RankingTestCase
{
    /** @param array<string, string|int|list<string|int>> $query */
    #[TestWith([['boatType' => 'other']])]
    #[TestWith([['boatType' => 'submarine']])]
    #[TestWith([['boatType' => '']])]
    #[TestWith([['distance' => 200]])]
    #[TestWith([['distance' => 'far']])]
    #[TestWith([['area' => 'not-a-uuid']])]
    #[TestWith([['area' => '']])]
    #[TestWith([['area' => ['a', 'b']]])]
    #[TestWith([['boatType' => ['windfoil', 'kitefoil']]])]
    #[TestWith([['distance' => [100, 500]]])]
    #[TestWith([['club' => 'not-a-uuid']])]
    #[TestWith([['club' => '']])]
    #[TestWith([['club' => ['a', 'b']]])]
    public function testAnInvalidChoiceIsRefused(array $query): void
    {
        $this->ranking($query);

        static::assertResponseStatusCodeSame(422);
    }

    public function testTheBoatTypeAndTheDistanceAreRequired(): void
    {
        static::createClient()->request('GET', '/api/rankings', [
            'auth_bearer' => FakeOidcProvider::accessToken(self::CAMILLE),
        ]);

        static::assertResponseStatusCodeSame(422);
    }

    public function testAnUnknownAreaIsNotFound(): void
    {
        $this->ranking(['area' => Uuid::v7()->toRfc4122()]);

        static::assertResponseStatusCodeSame(404);
    }

    public function testAPersonWithoutAProfileHasNoRanking(): void
    {
        $this->ranking(subject: 'nobody');

        static::assertResponseStatusCodeSame(404);
    }

    public function testAnUnknownClubIsNotFound(): void
    {
        $this->ranking(['club' => Uuid::v7()->toRfc4122()]);

        static::assertResponseStatusCodeSame(404);
    }

    public function testATokenIsNeeded(): void
    {
        static::createClient()->request('GET', '/api/rankings?boatType=windfoil&distance=100');

        static::assertResponseStatusCodeSame(401);
    }
}
