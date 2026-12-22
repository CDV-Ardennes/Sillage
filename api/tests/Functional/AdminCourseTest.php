<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Entity\CourseDirection;
use App\Repository\SpeedSessionCourseTimeRepository;
use App\Tests\Support\AdminCourseTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;

/** The session of the tests sails 200 m in 40 s, from 100 m to 300 m after the west side. */
#[CoversNothing]
final class AdminCourseTest extends AdminCourseTestCase
{
    private const string NAME = 'Tour de la bouée';

    #[\Override]
    protected function setUp(): void
    {
        parent::setUp();
        $this->logIn();
        self::session(self::DOMINIQUE);
    }

    public function testANewCourseHasTheTimesOfTheSessions(): void
    {
        $this->create(['name' => ' Tour de la bouée ']);

        static::assertResponseRedirects();
        static::assertSame(CourseDirection::OneWay, self::course(self::NAME)?->direction);
        static::assertSame(20_000, $this->time());
    }

    public function testTheListShowsTheNameAndTheDirection(): void
    {
        $this->create();

        $this->client->request('GET', '/admin/parcours?query=Tour');

        static::assertSelectorTextContains('table tbody', self::NAME);
        static::assertSelectorTextContains('table tbody', 'Sens unique');
    }

    public function testMovingALineComputesTheTimesAgain(): void
    {
        $this->create();

        $this->edit(['lines' => self::lines(150, 280)]);

        static::assertSame(26_000, $this->time());
    }

    public function testChangingTheDirectionComputesTheTimesAgain(): void
    {
        $this->create();

        $this->edit(['direction' => $this->choice('Aller-retour')]);

        static::assertSame(CourseDirection::RoundTrip, self::course(self::NAME)?->direction);
        static::assertNull($this->time());
    }

    public function testRenamingACourseKeepsItsTimes(): void
    {
        $this->create();
        // A wrong value shows that the times aren't computed again.
        self::entityManager()->getConnection()->executeStatement('UPDATE speed_session_course_time SET time_ms = 1');
        $lines = self::course(self::NAME)?->lines;

        $this->edit(['name' => 'Tour du lac']);

        static::assertSame($lines, self::course('Tour du lac')?->lines);
        static::assertSame(1, $this->time('Tour du lac'));
    }

    public function testDeletingACourseKeepsTheSessions(): void
    {
        $this->create();
        $crawler = $this->client->request('GET', '/admin/parcours?query=Tour');
        $id = self::course(self::NAME)?->id->toRfc4122();
        static::assertStringContainsString(
            "Supprimer le parcours «\u{A0}Tour de la bouée\u{A0}»\u{202F}?",
            $crawler->html(),
        );

        $this->client->request('POST', \sprintf('/admin/parcours/%s/delete', $id), [
            'token' => $crawler->filter('#action-confirmation-form input[name="token"]')->attr('value'),
        ]);

        static::assertResponseRedirects();
        static::assertNull(self::course(self::NAME));
        static::assertSame(1, self::entityManager()->getConnection()->fetchOne('SELECT count(*) FROM speed_session'));
    }

    /** @param array<string, string> $values */
    private function create(array $values = []): void
    {
        $this->submitForm('/admin/parcours/new', 'Course', [
            'name' => self::NAME,
            'direction' => $this->choice('Sens unique'),
            'lines' => self::lines(150, 250),
            ...$values,
        ]);
    }

    /** @param array<string, string> $values */
    private function edit(array $values): void
    {
        $id = self::course(self::NAME)?->id->toRfc4122() ?? '';
        $this->submitForm(\sprintf('/admin/parcours/%s/edit', $id), 'Course', $values);
    }

    private function time(string $name = self::NAME): ?int
    {
        $course = self::course($name);
        $courseTimes = static::getContainer()->get(SpeedSessionCourseTimeRepository::class);
        static::assertInstanceOf(SpeedSessionCourseTimeRepository::class, $courseTimes);
        $rows = $courseTimes->findBy(['course' => $course]);
        static::assertCount(1, $rows);

        return $rows[0]->time;
    }
}
