<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Tests\Support\SpeedSessionTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;

#[CoversNothing]
final class SpeedSessionTest extends SpeedSessionTestCase
{
    public function testASessionIsSaved(): void
    {
        $this->upload();

        static::assertResponseStatusCodeSame(200);
        static::assertJsonEquals([
            '@context' => '/api/contexts/SpeedSession',
            '@id' => '/api/speed_sessions/' . self::FIRST,
            '@type' => 'SpeedSession',
            ...$this->summary(),
        ]);

        $this->read('/' . self::FIRST);
        static::assertResponseIsSuccessful();
        static::assertJsonContains([
            ...$this->summary(),
            'fixes' => [
                [
                    'time' => 1_766_300_001_000,
                    'latitude' => 49.77,
                    'longitude' => 4.72,
                    'speed' => 5.25,
                    'accuracy' => 4,
                ],
                [
                    'time' => 1_766_300_002_000,
                    'latitude' => 49.7701,
                    'longitude' => 4.7202,
                    'speed' => 6,
                    'accuracy' => null,
                ],
                [
                    'time' => 1_766_300_003_500,
                    'latitude' => 49.7702,
                    'longitude' => 4.7204,
                    'speed' => 0,
                    'accuracy' => null,
                ],
            ],
        ]);
        static::assertSame(
            ['type' => 'LineString', 'coordinates' => [[4.72, 49.77], [4.7202, 49.7701], [4.7204, 49.7702]]],
            $this->savedSessions()[0]->track,
        );
    }

    public function testASessionSentTwiceIsSavedOnceWithTheSameAnswer(): void
    {
        $first = $this->upload()->toArray();
        // The first version wins: a finished session never changes.
        $second = $this->upload(['boatType' => 'kitefoil', 'best100m' => 99])->toArray();

        static::assertResponseStatusCodeSame(200);
        static::assertSame($first, $second);
        static::assertCount(1, $this->savedSessions());
    }

    /** The other tests send no source, as the apps installed before the import. */
    public function testASessionImportedFromAFileKeepsItsSource(): void
    {
        $this->upload(['source' => 'file']);

        static::assertResponseStatusCodeSame(200);
        static::assertJsonContains(['source' => 'file']);
        $this->read();
        static::assertJsonContains(['member' => [['source' => 'file']]]);
        $this->read('/' . self::FIRST);
        static::assertJsonContains(['source' => 'file']);
        $this->rank(false);
        static::assertJsonContains(['source' => 'file', 'ranked' => false]);
    }

    public function testASessionWithOnePointHasNoTrack(): void
    {
        $this->upload([
            'fixes' => [self::FIXES[0]],
            'best100m' => null,
            'best500m' => null,
            'best1000m' => null,
            'best1nm' => null,
        ]);

        static::assertResponseStatusCodeSame(200);
        static::assertNull($this->savedSessions()[0]->track);
    }

    public function testTheListHasOnlyTheSessionsOfTheSailorNewestFirst(): void
    {
        $this->upload();
        $this->upload([
            'startedAt' => '2026-01-02T10:00:00Z',
            'endedAt' => '2026-01-02T11:00:00Z',
        ], '019b4622-6a00-7000-8000-000000000003');
        $this->upload(id: self::SECOND, subject: self::DOMINIQUE);

        $response = $this->read();

        static::assertJsonContains([
            'totalItems' => 2,
            'member' => [['id' => '019b4622-6a00-7000-8000-000000000003'], $this->summary()],
        ]);
        static::assertStringNotContainsString('fixes', $response->getContent());
    }

    public function testTheSessionOfAnotherSailorIsNotFound(): void
    {
        $this->upload();

        $this->read('/' . self::FIRST, self::DOMINIQUE);
        static::assertResponseStatusCodeSame(404);

        $this->upload(['boatType' => 'kitefoil'], subject: self::DOMINIQUE);
        static::assertResponseStatusCodeSame(404);
        static::assertSame('windfoil', $this->savedSessions()[0]->boatType->value);
    }

    public function testAPersonWithoutAProfileHasNoSession(): void
    {
        $this->upload(subject: 'nobody');
        static::assertResponseStatusCodeSame(404);

        $this->read(subject: 'nobody');
        static::assertJsonContains(['totalItems' => 0]);
    }

    public function testTheIdentifierMustBeAUuid(): void
    {
        $this->upload(id: 'not-a-uuid');

        static::assertResponseStatusCodeSame(404);
    }

    public function testDeletingTheProfileDeletesItsSessions(): void
    {
        $this->upload();
        $this->upload(id: self::SECOND, subject: self::DOMINIQUE);

        $this->send('DELETE');

        static::assertResponseStatusCodeSame(204);
        $sessions = $this->savedSessions();
        static::assertCount(1, $sessions);
        static::assertSame(self::SECOND, $sessions[0]->id->toRfc4122());
    }

    /** @return array<string, mixed> */
    private function summary(): array
    {
        return [
            'id' => self::FIRST,
            'boatType' => 'windfoil',
            'startedAt' => '2025-12-21T06:53:20+00:00',
            'endedAt' => '2025-12-21T07:53:20+00:00',
            'best100m' => 21.4,
            'best500m' => 19.8,
            'best1000m' => 18.25,
            'best1nm' => null,
            'ranked' => true,
            'source' => 'phone',
        ];
    }
}
