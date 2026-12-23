<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use ApiPlatform\Test\ApiTestCase;
use ApiPlatform\Test\Client;
use App\ApiResource\CourseDetail;
use App\ApiResource\CourseListItem;
use App\Tests\Support\FakeOidcProvider;
use PHPUnit\Framework\Attributes\CoversNothing;

/** Reads the course of CourseFixtures, loaded by "make reset-test". */
#[CoversNothing]
final class CourseTest extends ApiTestCase
{
    protected static ?bool $alwaysBootKernel = true;

    public function testCollectionReturnsEveryCourseWithItsLines(): void
    {
        $response = self::createLoggedInClient()->request('GET', '/api/courses');

        static::assertResponseIsSuccessful();
        static::assertMatchesResourceCollectionJsonSchema(CourseListItem::class);
        /** @var array{totalItems: int, member: list<array{'@id': string, id: string}>} $collection */
        $collection = $response->toArray();
        static::assertSame(1, $collection['totalItems']);
        $id = $collection['member'][0]['id'];
        static::assertEquals(
            [
                '@id' => '/api/courses/' . $id,
                '@type' => 'Course',
                'id' => $id,
                'name' => 'Classique du Lac',
                'startLine' => [
                    'type' => 'LineString',
                    'coordinates' => [
                        [4.591_939, 49.873_891],
                        [4.590_103, 49.870_352],
                    ],
                ],
                'finishLine' => [
                    'type' => 'LineString',
                    'coordinates' => [
                        [4.618_596, 49.868_369],
                        [4.616_961, 49.865_22],
                    ],
                ],
                'intermediateLines' => [],
                'direction' => 'any',
            ],
            $collection['member'][0],
        );
    }

    public function testItemReturnsOneCourse(): void
    {
        $client = self::createLoggedInClient();
        /** @var array{member: list<array{'@id': string}>} $collection */
        $collection = $client->request('GET', '/api/courses')->toArray();

        $client->request('GET', $collection['member'][0]['@id']);

        static::assertResponseIsSuccessful();
        static::assertMatchesResourceItemJsonSchema(CourseDetail::class);
        static::assertJsonContains(['name' => 'Classique du Lac', 'direction' => 'any', 'intermediateLines' => []]);
    }

    public function testATokenIsNeeded(): void
    {
        static::createClient()->request('GET', '/api/courses');

        static::assertResponseStatusCodeSame(401);
    }

    private static function createLoggedInClient(): Client
    {
        return static::createClient([], ['auth_bearer' => FakeOidcProvider::accessToken('camille')]);
    }
}
