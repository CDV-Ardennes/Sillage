<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Push\ActivityPush;
use App\Tests\Support\FakeExpo;
use App\Tests\Support\GarminLog;
use App\Tests\Support\PushTestCase;
use PHPUnit\Framework\Attributes\CoversClass;

#[CoversClass(ActivityPush::class)]
final class ActivityPushTest extends PushTestCase
{
    public function testANewActivityNotifiesEachPhoneOfTheSailor(): void
    {
        $this->register();
        $this->register(self::OTHER_PHONE, self::OTHER_ADDRESS);

        $this->notify(['activityDetails' => [self::activity()]]);

        static::assertResponseStatusCodeSame(200);
        $message = [
            'title' => 'Nouvelle activité Garmin',
            'body' => 'Touchez pour l’importer dans Sillage.',
            'channelId' => 'garmin-activities',
            'data' => ['type' => 'garmin'],
        ];
        static::assertEqualsCanonicalizing(
            [['to' => self::ADDRESS] + $message, ['to' => self::OTHER_ADDRESS] + $message],
            FakeExpo::$messages,
        );
        static::assertNotContains(null, self::devices());
    }

    public function testSeveralActivitiesGiveOneNotification(): void
    {
        $this->register();

        $this->notify(['activityDetails' => [self::activity(1), self::activity(2), self::activity(3)]]);

        static::assertCount(1, FakeExpo::$messages);
        static::assertSame('3 nouvelles activités Garmin', FakeExpo::$messages[0]['title']);
        static::assertSame('Touchez pour les importer dans Sillage.', FakeExpo::$messages[0]['body']);
    }

    public function testTheOtherSailorsAreNotNotified(): void
    {
        $this->register(subject: self::DOMINIQUE);

        $this->notify(['activityDetails' => [self::activity()]]);

        static::assertCount(1, self::activities());
        static::assertSame([], FakeExpo::$messages);
    }

    public function testAnActivitySentTwiceGivesOneNotification(): void
    {
        $this->register();

        $this->notify(['activityDetails' => [self::activity(), self::activity()]]);
        $this->notify(['activityDetails' => [self::activity()]]);

        static::assertSame(['Nouvelle activité Garmin'], array_column(FakeExpo::$messages, 'title'));
    }

    public function testAnActivityThatCannotBeImportedGivesNone(): void
    {
        $this->register();

        $this->notify(['activityDetails' => [
            self::activity(1, ['activityType' => 'RUNNING']),
            self::activity(2, start: time() - (91 * 86_400)),
            self::activity(3, userId: 'unknown'),
            ['samples' => []] + self::activity(4),
        ]]);

        static::assertSame([], FakeExpo::$messages);
    }

    public function testAnIgnoredOrImportedActivityGivesNone(): void
    {
        $ignored = self::activity(1);
        $imported = self::activity(2, start: time() - (2 * 86_400));
        $this->notify(['activityDetails' => [$ignored, $imported]]);
        [$importedId, $ignoredId] = array_map(
            static fn($activity): string => $activity->id->toRfc4122(),
            self::activities(),
        );
        $this->garmin('PATCH', 'activities/' . $ignoredId, ['ignored' => true]);
        $this->upload(['source' => 'garmin'], $importedId);
        static::assertResponseStatusCodeSame(200);
        $this->register();

        $this->notify(['activityDetails' => [$ignored, $imported]]);

        static::assertSame([], FakeExpo::$messages);
    }

    public function testAnActivityDuringASessionOfThePhoneGivesNone(): void
    {
        $this->register();
        $start = time() - 86_400;
        $this->upload([
            'startedAt' => date(\DATE_ATOM, $start - 60),
            'endedAt' => date(\DATE_ATOM, $start + 1),
        ]);

        // The last one starts when the session ends.
        $this->notify(['activityDetails' => [self::activity(1, start: $start)]]);
        static::assertCount(1, self::activities());
        static::assertSame([], FakeExpo::$messages);

        $this->notify(['activityDetails' => [self::activity(2, start: $start + 1)]]);
        static::assertCount(1, FakeExpo::$messages);
    }

    public function testTheActivityIsSavedWhenExpoFails(): void
    {
        $this->register();
        FakeExpo::$isAvailable = false;

        $this->notify(['activityDetails' => [self::activity(1)]]);

        static::assertResponseStatusCodeSame(200);
        static::assertCount(1, self::activities());
        static::assertContains(
            'The notifications of new activities were not sent: Expo does not answer.',
            GarminLog::$messages,
        );

        FakeExpo::$isAvailable = true;
        FakeExpo::$status = 429;
        $this->notify(['activityDetails' => [self::activity(2)]]);

        static::assertResponseStatusCodeSame(200);
        static::assertCount(2, self::activities());
        static::assertSame([self::ADDRESS => null], self::devices());
    }

    public function testAPhoneThatExpoNoLongerKnowsIsDeleted(): void
    {
        $this->register();
        $this->register(self::OTHER_PHONE, self::OTHER_ADDRESS);
        FakeExpo::$ticketErrors = [self::ADDRESS => 'DeviceNotRegistered'];

        $this->notify(['activityDetails' => [self::activity()]]);

        static::assertSame([self::OTHER_ADDRESS], array_keys(self::devices()));
    }

    public function testTheTokensAreNotInTheLogs(): void
    {
        $this->register();
        $this->register(self::OTHER_PHONE, self::OTHER_ADDRESS);
        FakeExpo::$ticketErrors = [self::ADDRESS => 'DeviceNotRegistered', self::OTHER_ADDRESS => 'MessageTooBig'];

        $this->notify(['activityDetails' => [self::activity()]]);

        $log = implode("\n", GarminLog::$messages);
        static::assertStringContainsString('A notification was not delivered: MessageTooBig', $log);
        static::assertStringNotContainsString('PushToken', $log);
    }
}
