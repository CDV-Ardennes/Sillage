<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Tests\Support\AdminCourseTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;
use PHPUnit\Framework\Attributes\DataProvider;

#[CoversNothing]
final class AdminCourseFormTest extends AdminCourseTestCase
{
    private const string NAME = 'Tour de la bouée';
    private const string START = '{"type":"Feature","properties":{"name":"Départ"},"geometry":{"type":"LineString","coordinates":[[4.591939,49.873891],[4.590103,49.870352]]}}';
    private const string FINISH = '{"type":"Feature","properties":{"name":"Arrivée"},"geometry":{"type":"LineString","coordinates":[[4.618596,49.868369],[4.616961,49.86522]]}}';

    #[\Override]
    protected function setUp(): void
    {
        parent::setUp();
        $this->logIn();
    }

    public function testTheFormLoadsTheMap(): void
    {
        $this->client->request('GET', '/admin/parcours/new');

        static::assertSelectorExists('[data-map-editor="course_lines"] [data-map-editor-map]');
        static::assertSelectorTextContains('script[type="module"]', "import 'admin-course-lines'");
    }

    public function testTheLinesAreFoundByTheirNames(): void
    {
        $this->create(self::NAME, self::collection(self::FINISH, self::START));

        static::assertResponseRedirects();
        $course = self::course(self::NAME);
        static::assertSame(
            [
                [4.591_939, 49.873_891],
                [4.590_103, 49.870_352],
            ],
            $course?->startLine['coordinates'],
        );
        static::assertSame(
            [
                [4.618_596, 49.868_369],
                [4.616_961, 49.865_22],
            ],
            $course->finishLine['coordinates'],
        );

        // The form gives back the text, the start line first.
        $this->client->request('GET', \sprintf('/admin/parcours/%s/edit', $course->id->toRfc4122()));
        static::assertSelectorTextSame('textarea', self::collection(self::START, self::FINISH));
    }

    #[DataProvider('invalidLines')]
    public function testInvalidLinesAreRefused(string $lines, string $message): void
    {
        $this->create(self::NAME, $lines);

        static::assertResponseIsUnprocessable();
        static::assertSelectorTextSame('.invalid-feedback', $message);
        static::assertSelectorTextSame('textarea', $lines);
        static::assertNull(self::course(self::NAME));
    }

    /** @return iterable<string, array{string, string}> */
    public static function invalidLines(): iterable
    {
        $collection = 'Il faut une collection GeoJSON (FeatureCollection) de deux lignes.';
        $points = 'Chaque ligne doit avoir deux points différents.';

        yield 'empty' => ['', $collection];
        yield 'not JSON' => ['lake', $collection];
        yield 'a number' => ['12', $collection];
        yield 'a line alone' => ['{"type":"LineString","coordinates":[[5,50],[6,50]]}', $collection];
        yield 'one line' => [self::collection(self::START), $collection];
        yield 'three lines' => [self::collection(self::START, self::FINISH, self::FINISH), $collection];
        yield 'a point' => [
            self::collection(self::START, '{"type":"Feature","geometry":{"type":"Point","coordinates":[5,50]}}'),
            $collection,
        ];
        yield 'no geometry' => [self::collection(self::START, '{"type":"Feature","geometry":null}'), $collection];
        yield 'an altitude' => [self::collection(self::START, self::line('[5,50,1],[6,50,1]')), $collection];
        yield 'three points' => [self::collection(self::START, self::line('[5,50],[6,50],[7,50]')), $points];
        yield 'twice the same point' => [self::collection(self::START, self::line('[5,50],[5,50]')), $points];
        yield 'out of the globe' => [
            self::collection(self::START, self::line('[5,95],[6,95]')),
            "Un point d’une ligne est hors du globe\u{A0}: la longitude va de -180 à 180, et la latitude de -90 à 90.",
        ];
        yield 'crossing lines' => [
            self::collection(self::line('[5,50],[6,51]'), self::line('[5,51],[6,50]')),
            'Les deux lignes ne doivent ni se croiser ni se toucher.',
        ];
    }

    public function testTheNameIsRequired(): void
    {
        $this->create('  ', self::collection(self::START, self::FINISH));

        static::assertResponseIsUnprocessable();
        static::assertSelectorTextSame('.invalid-feedback', 'Cette valeur ne doit pas être vide.');
    }

    private static function collection(string ...$features): string
    {
        return \sprintf('{"type":"FeatureCollection","features":[%s]}', implode(',', $features));
    }

    private static function line(string $points): string
    {
        return \sprintf('{"type":"Feature","geometry":{"type":"LineString","coordinates":[%s]}}', $points);
    }

    private function create(string $name, string $lines): void
    {
        $this->submitForm('/admin/parcours/new', 'Course', ['name' => $name, 'lines' => $lines]);
    }
}
