<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Tests\Support\AdminTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;
use PHPUnit\Framework\Attributes\DataProvider;

#[CoversNothing]
final class AdminRecordAreaFormTest extends AdminTestCase
{
    private const string NAME = 'Lac du Der';

    #[\Override]
    protected function setUp(): void
    {
        parent::setUp();
        $this->logIn();
    }

    public function testTheFormLoadsTheMap(): void
    {
        $this->client->request('GET', '/admin/zones/new');

        static::assertSelectorExists('[data-map-editor-map]');
        static::assertSelectorTextContains('script[type="module"]', "import 'admin-outline'");
    }

    #[DataProvider('invalidOutlines')]
    public function testAnInvalidOutlineIsRefused(string $outline, string $message): void
    {
        $this->create(self::NAME, $outline);

        static::assertResponseIsUnprocessable();
        static::assertSelectorTextSame('.invalid-feedback', $message);
        static::assertSelectorTextSame('textarea', $outline);
        static::assertNull(self::area(self::NAME));
    }

    /** @return iterable<string, array{string, string}> */
    public static function invalidOutlines(): iterable
    {
        $polygon = 'Le contour doit être un polygone GeoJSON.';
        $hole = 'Le contour doit être un seul polygone, sans trou.';
        $open = 'Le contour doit avoir au moins 3 points, et se terminer sur son premier point.';
        $crossing = 'Les côtés du contour ne doivent ni se croiser ni se toucher.';
        $square = '[[5,50],[6,50],[6,51],[5,51],[5,50]]';

        yield 'empty' => ['', $polygon];
        yield 'not JSON' => ['lake', $polygon];
        yield 'a number' => ['12', $polygon];
        yield 'a line' => ['{"type":"LineString","coordinates":[[5,50],[6,50]]}', $polygon];
        yield 'no position' => ['{"type":"Polygon","coordinates":[]}', $polygon];
        yield 'a text as longitude' => ['{"type":"Polygon","coordinates":[[["5",50],[6,50],[6,51],[5,50]]]}', $polygon];
        yield 'an altitude' => ['{"type":"Polygon","coordinates":[[[5,50,1],[6,50,1],[6,51,1],[5,50,1]]]}', $polygon];
        yield 'a hole' => [
            \sprintf('{"type":"Polygon","coordinates":[%s,[[5.1,50.1],[5.2,50.1],[5.2,50.2],[5.1,50.1]]]}', $square),
            $hole,
        ];
        yield 'not closed' => ['{"type":"Polygon","coordinates":[[[5,50],[6,50],[6,51],[5,51]]]}', $open];
        yield 'two points' => ['{"type":"Polygon","coordinates":[[[5,50],[6,50],[5,50]]]}', $open];
        yield 'out of the globe' => [
            '{"type":"Polygon","coordinates":[[[5,95],[6,95],[6,96],[5,95]]]}',
            "Un point du contour est hors du globe\u{A0}: la longitude va de -180 à 180, et la latitude de -90 à 90.",
        ];
        yield 'crossing sides' => [
            '{"type":"Polygon","coordinates":[[[5,50],[6,51],[6,50],[5,51],[5,50]]]}',
            $crossing,
        ];
        yield 'no surface' => ['{"type":"Polygon","coordinates":[[[5,50],[6,50],[7,50],[5,50]]]}', $crossing];
    }

    public function testTheNameIsRequired(): void
    {
        $this->create('  ', self::outline());

        static::assertResponseIsUnprocessable();
        static::assertSelectorTextSame('.invalid-feedback', 'Cette valeur ne doit pas être vide.');
    }

    private function create(string $name, string $outline): void
    {
        $this->submitForm('/admin/zones/new', 'RecordArea', ['name' => $name, 'polygon' => $outline]);
    }
}
