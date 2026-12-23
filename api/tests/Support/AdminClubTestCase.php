<?php

declare(strict_types=1);

namespace App\Tests\Support;

use App\Entity\Club;

/** Fills the form of a club. */
abstract class AdminClubTestCase extends AdminTestCase
{
    protected const string NAME = 'Voiles de Meuse';

    #[\Override]
    protected function setUp(): void
    {
        parent::setUp();
        $this->logIn();
    }

    /** @param array<string, string|bool> $values */
    protected function create(array $values = []): void
    {
        $this->submitForm('/admin/clubs/new', 'Club', [
            'name' => self::NAME,
            'town' => 'Givet',
            'location' => '{"type":"Point","coordinates":[4.8237,50.1364]}',
            ...$values,
        ]);
    }

    /** @param array<string, string|bool> $values */
    protected function edit(array $values): void
    {
        $this->submitForm($this->path('edit'), 'Club', $values);
    }

    protected function path(string $action): string
    {
        return \sprintf('/admin/clubs/%s/%s', self::club()->id->toRfc4122(), $action);
    }

    protected static function club(): Club
    {
        self::entityManager()->clear();
        $club = self::entityManager()->getRepository(Club::class)->findOneBy(['name' => self::NAME]);
        static::assertInstanceOf(Club::class, $club);

        return $club;
    }
}
