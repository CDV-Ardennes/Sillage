<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Entity\Club;
use App\Entity\SpeedSession;
use App\Tests\Support\AdminClubTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;

#[CoversNothing]
final class AdminClubTest extends AdminClubTestCase
{
    public function testAClubIsCreatedWithItsPoint(): void
    {
        $this->create(['name' => ' Voiles de Meuse ', 'town' => ' Givet ']);

        static::assertResponseRedirects();
        $club = self::club();
        static::assertSame('Givet', $club->town);
        static::assertSame(['type' => 'Point', 'coordinates' => [4.8237, 50.1364]], $club->location);
        static::assertNull($club->logo);
    }

    public function testTheListShowsTheTownAndTheNumberOfMembers(): void
    {
        $this->create();
        $this->addMember();

        $crawler = $this->client->request('GET', '/admin/clubs', ['query' => 'givet']);

        static::assertCount(1, $crawler->filter('tbody tr[data-id]'));
        static::assertSame('Givet', trim($crawler->filter('td[data-column="town"]')->text()));
        static::assertSame('1', trim($crawler->filter('td[data-column="id"]')->text()));
    }

    public function testAClubCanChange(): void
    {
        $this->create();

        $this->edit(['town' => 'Fumay', 'location' => '{"type":"Point","coordinates":[4.7,49.99]}']);

        static::assertResponseRedirects();
        static::assertSame('Fumay', self::club()->town);
        static::assertSame([4.7, 49.99], self::club()->location['coordinates']);
    }

    public function testDeletingAClubKeepsItsMembersAndTheirSessions(): void
    {
        $this->create();
        $this->addMember();
        self::session(self::DOMINIQUE);
        $path = $this->path('delete');
        $crawler = $this->client->request('GET', '/admin/clubs', ['query' => self::NAME]);
        static::assertStringContainsString(
            "Supprimer le club «\u{A0}Voiles de Meuse\u{A0}»\u{202F}? Son seul membre n’aura plus de club.",
            html_entity_decode($crawler->html()),
        );

        $this->client->request('POST', $path, [
            'token' => $crawler->filter('#action-confirmation-form input[name="token"]')->attr('value'),
        ]);

        static::assertResponseRedirects();
        static::assertNull(self::entityManager()->getRepository(Club::class)->findOneBy(['name' => self::NAME]));
        static::assertNull(self::sailor(self::DOMINIQUE)->club);
        static::assertSame(1, self::entityManager()->getRepository(SpeedSession::class)->count());
    }

    private function addMember(): void
    {
        $sailor = self::sailor(self::DOMINIQUE);
        $club = self::entityManager()->getRepository(Club::class)->findOneBy(['name' => self::NAME]);
        static::assertInstanceOf(Club::class, $club);
        $sailor->join($club);
        self::entityManager()->flush();
    }
}
