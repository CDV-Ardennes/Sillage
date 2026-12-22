<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use ApiPlatform\Test\ApiTestCase;
use ApiPlatform\Test\Client;
use App\ApiResource\RecordAreaDetail;
use App\ApiResource\RecordAreaListItem;
use App\Tests\Support\FakeOidcProvider;
use PHPUnit\Framework\Attributes\CoversNothing;

/** Reads the areas of RecordAreaFixtures, loaded by "make reset-test". */
#[CoversNothing]
final class RecordAreaTest extends ApiTestCase
{
    protected static ?bool $alwaysBootKernel = true;

    public function testCollectionReturnsEveryAreaWithItsPolygon(): void
    {
        $response = self::createLoggedInClient()->request('GET', '/api/record_areas');

        static::assertResponseIsSuccessful();
        static::assertResponseHeaderSame('content-type', 'application/ld+json');
        static::assertMatchesResourceCollectionJsonSchema(RecordAreaListItem::class);
        static::assertJsonContains(['@type' => 'Collection', 'totalItems' => 2]);

        /** @var array{member: list<array{'@id': string, id: string, name: string, polygon: array{type: string, coordinates: list<list<array{float, float}>>}}>} $collection */
        $collection = $response->toArray();
        static::assertSame(['Lac de Bairon', 'Lac des Vieilles-Forges'], array_column($collection['member'], 'name'));

        foreach ($collection['member'] as $area) {
            static::assertSame('/api/record_areas/' . $area['id'], $area['@id']);
            static::assertSame('Polygon', $area['polygon']['type']);
            static::assertCount(1, $area['polygon']['coordinates']);

            $ring = $area['polygon']['coordinates'][0];
            static::assertGreaterThanOrEqual(4, \count($ring));
            static::assertSame($ring[0], $ring[\count($ring) - 1]);
            // GeoJSON puts the longitude first: both lakes are around 4.7° E, 49.7° N.
            static::assertEqualsWithDelta(4.7, $ring[0][0], 0.2);
            static::assertEqualsWithDelta(49.7, $ring[0][1], 0.3);
        }
    }

    public function testItemReturnsOneArea(): void
    {
        $client = self::createLoggedInClient();
        /** @var array{member: list<array{'@id': string, id: string, name: string}>} $collection */
        $collection = $client->request('GET', '/api/record_areas')->toArray();
        $area = $collection['member'][0];

        $client->request('GET', $area['@id']);

        static::assertResponseIsSuccessful();
        static::assertMatchesResourceItemJsonSchema(RecordAreaDetail::class);
        static::assertJsonContains(['@id' => '/api/record_areas/' . $area['id'], 'name' => 'Lac de Bairon']);
    }

    public function testUnknownAreaIsNotFound(): void
    {
        self::createLoggedInClient()->request('GET', '/api/record_areas/019b0000-0000-7000-8000-000000000000');

        static::assertResponseStatusCodeSame(404);
    }

    public function testAreasAreReadOnly(): void
    {
        self::createLoggedInClient()->request('POST', '/api/record_areas', [
            'headers' => ['Content-Type' => 'application/ld+json'],
            'json' => ['name' => 'Lac du Der'],
        ]);

        static::assertResponseStatusCodeSame(405);
    }

    private static function createLoggedInClient(): Client
    {
        return static::createClient([], ['auth_bearer' => FakeOidcProvider::accessToken('camille')]);
    }
}
