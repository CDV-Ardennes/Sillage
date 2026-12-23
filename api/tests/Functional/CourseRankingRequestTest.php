<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Tests\Support\CourseTestCase;
use App\Tests\Support\FakeOidcProvider;
use PHPUnit\Framework\Attributes\CoversNothing;
use PHPUnit\Framework\Attributes\TestWith;
use Symfony\Component\Uid\Uuid;

#[CoversNothing]
final class CourseRankingRequestTest extends CourseTestCase
{
    /** @param array<string, string|list<string>> $query */
    #[TestWith([['boatType' => 'other']])]
    #[TestWith([['boatType' => '']])]
    #[TestWith([['course' => 'not-a-uuid']])]
    #[TestWith([['course' => '']])]
    #[TestWith([['course' => ['a', 'b']]])]
    #[TestWith([['club' => 'not-a-uuid']])]
    #[TestWith([['club' => '']])]
    #[TestWith([['club' => ['a', 'b']]])]
    public function testAnInvalidChoiceIsRefused(array $query): void
    {
        $this->courseRanking($query);

        static::assertResponseStatusCodeSame(422);
    }

    public function testTheCourseAndTheBoatTypeAreRequired(): void
    {
        static::createClient()->request('GET', '/api/course_rankings', [
            'auth_bearer' => FakeOidcProvider::accessToken(self::CAMILLE),
        ]);

        static::assertResponseStatusCodeSame(422);
    }

    public function testAnUnknownCourseIsNotFound(): void
    {
        $this->courseRanking(['course' => Uuid::v7()->toRfc4122()]);

        static::assertResponseStatusCodeSame(404);
    }

    public function testAnUnknownClubIsNotFound(): void
    {
        $this->courseRanking(['club' => Uuid::v7()->toRfc4122()]);

        static::assertResponseStatusCodeSame(404);
    }

    public function testATokenIsNeeded(): void
    {
        static::createClient()->request('GET', '/api/course_rankings?boatType=windfoil&course=' . $this->courseId);

        static::assertResponseStatusCodeSame(401);
    }

    public function testAPersonWithoutAProfileHasNoRanking(): void
    {
        $this->courseRanking(subject: 'nobody');

        static::assertResponseStatusCodeSame(404);
    }
}
