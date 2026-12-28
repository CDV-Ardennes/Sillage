<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Tests\Support\SpeedSessionTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;
use PHPUnit\Framework\Attributes\DataProvider;

#[CoversNothing]
final class SpeedSessionValidationTest extends SpeedSessionTestCase
{
    /** @param array<string, mixed> $changes */
    #[DataProvider('invalidSessions')]
    public function testAnInvalidSessionIsRefusedInFrench(array $changes, string $property, string $message): void
    {
        $this->upload($changes);

        static::assertResponseStatusCodeSame(422);
        static::assertJsonContains(['violations' => [['propertyPath' => $property, 'message' => $message]]]);
        static::assertCount(0, $this->savedSessions());
    }

    /** @return iterable<string, array{array<string, mixed>, string, string}> */
    public static function invalidSessions(): iterable
    {
        $end = 'La session doit se terminer après son début.';
        yield 'ends before its start' => [['endedAt' => '2025-12-21T06:00:00Z'], 'endedAt', $end];
        yield 'ends at its start' => [['endedAt' => '2025-12-21T06:53:20Z'], 'endedAt', $end];

        yield 'without points' => [
            ['fixes' => []],
            'fixes',
            'Cette collection doit contenir 1 élément ou plus.',
        ];

        $point = 'Un point GPS de la session n’est pas valide.';
        yield 'latitude out of range' => [['fixes' => [['latitude' => 91] + self::FIXES[0]]], 'fixes', $point];
        yield 'longitude out of range' => [['fixes' => [['longitude' => -181] + self::FIXES[0]]], 'fixes', $point];
        yield 'negative speed' => [['fixes' => [['speed' => -1] + self::FIXES[0]]], 'fixes', $point];
        yield 'time as text' => [['fixes' => [['time' => '2025-12-21'] + self::FIXES[0]]], 'fixes', $point];
        yield 'point without position' => [['fixes' => [['time' => 1_766_300_001_000, 'speed' => 1]]], 'fixes', $point];
        yield 'point that is not an object' => [['fixes' => [12]], 'fixes', $point];

        $order = 'Les points GPS de la session doivent être dans l’ordre chronologique.';
        yield 'points in another order' => [['fixes' => array_reverse(self::FIXES)], 'fixes', $order];
        yield 'two points at the same time' => [['fixes' => [self::FIXES[0], self::FIXES[0]]], 'fixes', $order];

        yield 'negative best' => [['best500m' => -1], 'best500m', 'Cette valeur doit être strictement positive.'];
    }

    /** @param array<string, mixed> $changes */
    #[DataProvider('wrongTypes')]
    public function testAWrongTypeIsAViolation(array $changes, string $property): void
    {
        $this->upload($changes);

        static::assertResponseStatusCodeSame(422);
        static::assertJsonContains(['violations' => [['propertyPath' => $property]]]);
    }

    /** @return iterable<string, array{array<string, mixed>, string}> */
    public static function wrongTypes(): iterable
    {
        yield 'unknown boat type' => [['boatType' => 'submarine'], 'boatType'];
        yield 'unknown source' => [['source' => 'satellite'], 'source'];
        yield 'date that is not a date' => [['startedAt' => 'yesterday-ish'], 'startedAt'];
        yield 'points that are not a list' => [['fixes' => 'none'], 'fixes'];
        yield 'best as text' => [['best100m' => 'fast'], 'best100m'];
    }
}
