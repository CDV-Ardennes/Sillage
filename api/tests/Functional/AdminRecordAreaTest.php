<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Repository\SpeedSessionAreaBestRepository;
use App\Tests\Support\AdminTestCase;
use App\Tests\Support\FakeOidcProvider;
use PHPUnit\Framework\Attributes\CoversNothing;

#[CoversNothing]
final class AdminRecordAreaTest extends AdminTestCase
{
    private const string NAME = 'Lac du Der';

    #[\Override]
    protected function setUp(): void
    {
        parent::setUp();
        $this->logIn();
    }

    public function testANewAreaIsInTheAppWithItsBestSpeeds(): void
    {
        $session = self::session(self::DOMINIQUE);
        $this->create(' Lac du Der ', self::outline());
        static::assertResponseRedirects();

        static::assertSame([$session->id->toRfc4122()], $this->rankedSessions());

        $this->client->request('GET', '/api/record_areas', server: [
            'HTTP_AUTHORIZATION' => 'Bearer ' . FakeOidcProvider::accessToken('anyone'),
        ]);
        /** @var array{member: list<array{name: string, polygon: array<string, mixed>}>} $areas */
        $areas = json_decode((string) $this->client->getResponse()->getContent(), associative: true);
        $polygons = array_column($areas['member'], 'polygon', 'name');
        static::assertEquals(json_decode(self::outline(), associative: true), $polygons[self::NAME]);
    }

    public function testRenamingAnAreaKeepsItsOutlineAndItsBestSpeeds(): void
    {
        self::session(self::DOMINIQUE);
        $this->create(self::NAME, self::outline());
        $bests = $this->rankedSessions();
        $polygon = self::area(self::NAME)?->polygon;
        // A wrong value shows that the best speeds aren't computed again.
        self::entityManager()->getConnection()->executeStatement('UPDATE speed_session_area_best SET best_100m = 1');

        $this->edit(self::NAME, ['name' => 'Lac d’Orient']);

        static::assertNull(self::area(self::NAME));
        static::assertSame($polygon, self::area('Lac d’Orient')?->polygon);
        static::assertCount(1, $bests);
        static::assertSame(1.0, $this->bestSpeed('Lac d’Orient'));
    }

    public function testChangingTheOutlineComputesTheBestSpeedsAgain(): void
    {
        self::session(self::DOMINIQUE);
        $inside = self::session(self::DOMINIQUE, self::WEST + 0.03);
        $this->create(self::NAME, self::outline());

        $this->edit(self::NAME, ['polygon' => self::outline(self::WEST + 0.03)]);

        static::assertSame([$inside->id->toRfc4122()], $this->rankedSessions());
        static::assertEqualsWithDelta(9.72, $this->bestSpeed(self::NAME), 0.1);
    }

    public function testAnInvalidChangeSavesNothing(): void
    {
        $this->create(self::NAME, self::outline());

        $this->edit(self::NAME, ['name' => 'Lac d’Orient', 'polygon' => '{}']);

        static::assertResponseIsUnprocessable();
        static::assertNotNull(self::area(self::NAME));
    }

    public function testDeletingAnAreaKeepsTheSessions(): void
    {
        $session = self::session(self::DOMINIQUE);
        $this->create(self::NAME, self::outline());

        $crawler = $this->client->request('GET', '/admin/zones?query=Der');
        $id = self::area(self::NAME)?->id->toRfc4122();
        static::assertStringContainsString("Supprimer la zone «\u{A0}Lac du Der\u{A0}»\u{A0}?", $crawler->html());
        $this->client->request('POST', \sprintf('/admin/zones/%s/delete', $id), [
            'token' => $crawler->filter('#action-confirmation-form input[name="token"]')->attr('value'),
        ]);

        static::assertResponseRedirects();
        static::assertNull(self::area(self::NAME));
        self::entityManager()->clear();
        static::assertNotNull(self::entityManager()->find($session::class, $session->id));
    }

    private function create(string $name, string $outline): void
    {
        $this->submitForm('/admin/zones/new', 'RecordArea', ['name' => $name, 'polygon' => $outline]);
    }

    /** @param array<string, string> $values */
    private function edit(string $name, array $values): void
    {
        $id = self::area($name)?->id->toRfc4122() ?? '';
        $this->submitForm(\sprintf('/admin/zones/%s/edit', $id), 'RecordArea', $values);
    }

    /** @return list<string> the sessions that have their best speeds in the area of the test */
    private function rankedSessions(): array
    {
        /** @var list<string> */
        return self::entityManager()
            ->getConnection()
            ->fetchFirstColumn('SELECT session_id FROM speed_session_area_best WHERE area_id = :area', [
                'area' => self::area(self::NAME)?->id->toRfc4122(),
            ]);
    }

    private function bestSpeed(string $name): ?float
    {
        $areaBests = static::getContainer()->get(SpeedSessionAreaBestRepository::class);
        static::assertInstanceOf(SpeedSessionAreaBestRepository::class, $areaBests);

        return $areaBests->findOneBy(['area' => self::area($name)])?->best100m;
    }
}
