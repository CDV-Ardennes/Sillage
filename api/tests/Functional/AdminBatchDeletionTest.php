<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Entity\Club;
use App\Entity\Course;
use App\Entity\CourseDirection;
use App\Entity\RecordArea;
use App\Entity\SpeedSession;
use App\Tests\Support\AdminTestCase;
use App\Tests\Support\BatchDeletion;
use PHPUnit\Framework\Attributes\CoversNothing;

/** The sailors and the admins have their own tests. */
#[CoversNothing]
final class AdminBatchDeletionTest extends AdminTestCase
{
    use BatchDeletion;

    #[\Override]
    protected function setUp(): void
    {
        parent::setUp();
        $this->logIn();
        self::session(self::DOMINIQUE);
    }

    public function testDeletingSeveralAreasKeepsTheSessions(): void
    {
        $polygon = ['type' => 'Polygon', 'coordinates' => [[[5, 49], [6, 49], [6, 51], [5, 49]]]];
        $areas = [
            new RecordArea('Lac 1', $polygon),
            new RecordArea('Lac 2', $polygon),
            new RecordArea('Lac 3', $polygon),
        ];
        $this->save(...$areas);
        $list = $this->client->request('GET', '/admin/zones');
        self::assertBatchConfirmation(
            "Supprimer les zones sélectionnées (%num_items%)\u{202F}? Leurs records sont supprimés aussi. Les sessions restent.",
            $list,
        );

        $this->batchDelete($list, $areas[0]->id, $areas[1]->id);

        $this->assertDeleted('2 éléments supprimés.');
        static::assertNull(self::area('Lac 1'));
        static::assertNull(self::area('Lac 2'));
        static::assertNotNull(self::area('Lac 3'));
        static::assertSame(1, self::entityManager()->getRepository(SpeedSession::class)->count());
    }

    public function testDeletingSeveralCoursesKeepsTheSessions(): void
    {
        $lines = [
            'type' => 'MultiLineString',
            'coordinates' => [[[5.0, 49.0], [5.0, 50.0]], [[6.0, 49.0], [6.0, 50.0]]],
        ];
        $courses = [
            new Course('Tour 1', $lines, CourseDirection::Any),
            new Course('Tour 2', $lines, CourseDirection::Any),
        ];
        $this->save(...$courses);
        $list = $this->client->request('GET', '/admin/parcours');
        self::assertBatchConfirmation(
            "Supprimer les parcours sélectionnés (%num_items%)\u{202F}? Leurs temps sont supprimés aussi. Les sessions restent.",
            $list,
        );

        $this->batchDelete($list, $courses[0]->id, $courses[1]->id);

        $this->assertDeleted('2 éléments supprimés.');
        static::assertSame(0, self::entityManager()
            ->getRepository(Course::class)
            ->count(['name' => ['Tour 1', 'Tour 2']]));
        static::assertSame(1, self::entityManager()->getRepository(SpeedSession::class)->count());
    }

    public function testDeletingSeveralClubsKeepsTheirMembers(): void
    {
        $point = ['type' => 'Point', 'coordinates' => [4.8237, 50.1364]];
        $clubs = [new Club('Voiles 1', 'Givet', $point), new Club('Voiles 2', 'Givet', $point)];
        $sailor = self::sailor(self::DOMINIQUE);
        $sailor->join($clubs[0]);
        $this->save(...$clubs);
        $list = $this->client->request('GET', '/admin/clubs');
        self::assertBatchConfirmation(
            "Supprimer les clubs sélectionnés (%num_items%)\u{202F}? Leurs membres n’auront plus de club. Leurs sessions restent.",
            $list,
        );

        $this->batchDelete($list, $clubs[0]->id, $clubs[1]->id);

        $this->assertDeleted('2 éléments supprimés.');
        static::assertSame(0, self::entityManager()->getRepository(Club::class)->count(['town' => 'Givet']));
        static::assertNull(self::sailor(self::DOMINIQUE)->club);
        static::assertSame(1, self::entityManager()->getRepository(SpeedSession::class)->count());
    }

    public function testTheMessageAgreesWithASingleItem(): void
    {
        $club = new Club('Voiles 1', 'Givet', ['type' => 'Point', 'coordinates' => [4.8237, 50.1364]]);
        $this->save($club);

        $this->batchDelete($this->client->request('GET', '/admin/clubs'), $club->id);

        $this->assertDeleted('1 élément supprimé.');
    }

    private function save(object ...$entities): void
    {
        foreach ($entities as $entity) {
            self::entityManager()->persist($entity);
        }
        self::entityManager()->flush();
    }

    private function assertDeleted(string $message): void
    {
        static::assertResponseRedirects();
        $this->client->followRedirect();
        static::assertSelectorTextContains('.alert-success', $message);
    }
}
