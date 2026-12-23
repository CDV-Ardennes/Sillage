<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Contact\ContactMailer;
use App\Contact\ContactType;
use App\Controller\ContactController;
use App\Tests\Support\ContactTestCase;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Component\Mime\Email;

#[CoversClass(ContactController::class)]
#[CoversClass(ContactMailer::class)]
#[CoversClass(ContactType::class)]
final class ContactMessageTest extends ContactTestCase
{
    public function testAMessageIsSentToTheCdvAndAReplyGoesToTheVisitor(): void
    {
        $this->send([...self::QUESTION, 'organisation' => 'Ligue de voile']);

        static::assertResponseRedirects('/contact/merci', 303);
        static::assertResponseNotHasHeader('Set-Cookie');
        $email = self::sentEmail();
        static::assertEmailHeaderSame($email, 'To', 'contact@test.example');
        static::assertEmailHeaderSame($email, 'From', 'Sillage <sillage@test.example>');
        static::assertEmailHeaderSame($email, 'Reply-To', 'camille@example.com');
        static::assertEmailSubjectContains($email, "[Sillage] Question\u{a0}: Ligue de voile");
        foreach ([...self::QUESTION, 'subject' => 'Question', 'organisation' => 'Ligue de voile'] as $text) {
            static::assertEmailTextBodyContains($email, $text);
        }
        static::assertEmailTextBodyNotContains($email, 'logo');

        $this->client->followRedirect();
        static::assertResponseStatusCodeSame(200);
        static::assertSelectorTextSame('h1', 'Message envoyé');
    }

    public function testAClubGivesItsNameAndItsTown(): void
    {
        // The browser hides these fields, but can send them.
        $this->send([...self::CLUB, 'waterName' => 'Ignoré', 'organisation' => 'Ignorée']);

        static::assertResponseRedirects('/contact/merci', 303);
        $email = self::sentEmail();
        static::assertEmailSubjectContains($email, "[Sillage] Inscrire mon club\u{a0}: Voile du Lac");
        static::assertEmailTextBodyContains($email, "Commune du club\u{a0}: Givet");
        static::assertEmailTextBodyContains($email, 'Pensez à demander le logo du club');
        static::assertEmailTextBodyNotContains($email, 'Ignoré');
    }

    public function testAnAreaOrACourseGivesTheWaterAndItsLimits(): void
    {
        $this->send(self::WATER);

        static::assertResponseRedirects('/contact/merci', 303);
        $email = self::sentEmail();
        static::assertEmailSubjectContains($email, "[Sillage] Proposer une zone ou un parcours\u{a0}: Grand Lac");
        static::assertEmailTextBodyContains($email, 'De la digue à la pointe nord');
    }

    /**
     * @param array<string, string> $fields
     * @param list<string>          $invalid
     */
    #[DataProvider('invalidMessages')]
    public function testAnInvalidMessageIsNotSent(array $fields, array $invalid): void
    {
        $page = $this->send($fields);

        static::assertResponseStatusCodeSame(422);
        static::assertEmailCount(0);
        static::assertPageTitleSame("Erreur\u{a0}: message non envoyé | Sillage");
        static::assertSame(
            array_map(static fn(string $field): string => '#contact_' . $field, $invalid),
            $page->filter('[role="alert"] a')->extract(['href']),
        );
        foreach ($invalid as $field) {
            static::assertSelectorExists(\sprintf('#contact_%s[aria-describedby*="contact_%1$s_error1"]', $field));
            static::assertSelectorExists(\sprintf('#contact_%s_error1', $field));
        }
    }

    /** @return iterable<string, array{array<string, string>, list<string>}> */
    public static function invalidMessages(): iterable
    {
        yield 'nothing' => [[], ['name', 'email', 'subject']];
        yield 'spaces' => [[...self::QUESTION, 'name' => ' ', 'message' => ' '], ['name', 'message']];
        yield 'invalid email' => [[...self::QUESTION, 'email' => 'camille'], ['email']];
        yield 'email that the mailer refuses' => [[...self::QUESTION, 'email' => 'camille..m@example.com'], ['email']];
        yield 'unknown subject' => [[...self::QUESTION, 'subject' => 'inconnu'], ['subject']];
        yield 'long message' => [[...self::QUESTION, 'message' => str_repeat('a', times: 5001)], ['message']];
        yield 'club without name nor town' => [
            [...self::CLUB, 'clubName' => '', 'clubTown' => ''],
            ['clubName', 'clubTown'],
        ];
        yield 'area without water nor limits' => [
            [...self::WATER, 'waterName' => '', 'limits' => ''],
            ['waterName', 'limits'],
        ];
    }

    private static function sentEmail(): Email
    {
        static::assertEmailCount(1);
        $email = static::getMailerMessage();
        static::assertInstanceOf(Email::class, $email);

        return $email;
    }
}
