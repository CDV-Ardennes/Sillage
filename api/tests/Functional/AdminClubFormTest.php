<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Tests\Support\AdminClubTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;
use PHPUnit\Framework\Attributes\DataProvider;

#[CoversNothing]
final class AdminClubFormTest extends AdminClubTestCase
{
    public function testTheFormLoadsTheMap(): void
    {
        $this->client->request('GET', '/admin/clubs/new');

        static::assertSelectorExists('[data-map-editor="club_point"] [data-map-editor-map]');
        static::assertSelectorTextContains('script[type="module"]', "import 'admin-club-point'");
        // Nothing to remove yet.
        static::assertSelectorNotExists('input[name="Club[logo][isRemoved]"]');
    }

    #[DataProvider('invalidPoints')]
    public function testAnInvalidPointIsRefused(string $point): void
    {
        $this->create(['location' => $point]);

        static::assertResponseIsUnprocessable();
        static::assertSelectorTextSame(
            '.invalid-feedback',
            "Il faut un point GeoJSON\u{A0}: la longitude va de -180 à 180, et la latitude de -90 à 90.",
        );
        static::assertSelectorTextSame('textarea', $point);
    }

    /** @return iterable<string, array{string}> */
    public static function invalidPoints(): iterable
    {
        yield 'empty' => [''];
        yield 'not JSON' => ['Givet'];
        yield 'a line' => ['{"type":"LineString","coordinates":[[5,50],[6,50]]}'];
        yield 'no position' => ['{"type":"Point","coordinates":[]}'];
        yield 'a text as longitude' => ['{"type":"Point","coordinates":["5",50]}'];
        yield 'an altitude' => ['{"type":"Point","coordinates":[5,50,1]}'];
        yield 'out of the globe' => ['{"type":"Point","coordinates":[50,95]}'];
    }

    public function testTheNameAndTheTownAreRequired(): void
    {
        $this->create(['name' => ' ', 'town' => '']);

        static::assertResponseIsUnprocessable();
        static::assertSelectorCount(2, '.invalid-feedback:contains("Cette valeur ne doit pas être vide.")');
    }
}
