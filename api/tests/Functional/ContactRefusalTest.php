<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Contact\ContactMailer;
use App\Contact\HCaptchaVerifier;
use App\Controller\ContactController;
use App\Tests\Support\ContactTestCase;
use App\Tests\Support\FakeHCaptcha;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\DataProvider;
use Psr\Log\AbstractLogger;
use Symfony\Component\Mailer\Exception\TransportException;
use Symfony\Component\Mailer\MailerInterface;
use Symfony\Contracts\Translation\TranslatorInterface;

/** Whatever happens, the visitor keeps their text (ADR 0030). */
#[CoversClass(ContactController::class)]
#[CoversClass(ContactMailer::class)]
#[CoversClass(HCaptchaVerifier::class)]
final class ContactRefusalTest extends ContactTestCase
{
    #[DataProvider('failedChecks')]
    public function testAMessageWithoutTheCheckIsNotSent(?string $answer, string $error): void
    {
        $this->send(self::QUESTION, $answer);

        static::assertResponseStatusCodeSame(422);
        static::assertEmailCount(0);
        static::assertSelectorTextContains('#contact_captcha_error1', $error);
        static::assertSelectorTextSame('#contact_message', self::QUESTION['message']);
    }

    /** @return iterable<string, array{string|null, string}> */
    public static function failedChecks(): iterable
    {
        yield 'missing' => [null, 'Effectuez la vérification anti-robot.'];
        yield 'refused' => ['wrong', 'La vérification anti-robot a échoué.'];
    }

    public function testAMessageIsNotSentWhenHCaptchaDoesNotAnswer(): void
    {
        FakeHCaptcha::$isAvailable = false;

        $this->send(self::QUESTION);

        static::assertResponseStatusCodeSame(422);
        static::assertEmailCount(0);
        static::assertSelectorTextContains('#contact_captcha_error1', 'La vérification anti-robot a échoué.');
        static::assertSelectorTextSame('#contact_message', self::QUESTION['message']);
    }

    public function testTheFourthMessageIn15MinutesIsRefusedAndKeepsItsText(): void
    {
        for ($message = 1; $message <= 3; ++$message) {
            $this->send(self::QUESTION);
            static::assertResponseRedirects('/contact/merci', 303);
        }

        $this->send(self::QUESTION);

        static::assertResponseStatusCodeSame(429);
        static::assertResponseHasHeader('Retry-After');
        // The first three.
        static::assertEmailCount(3);
        static::assertSame(3, FakeHCaptcha::$requests);
        static::assertSelectorTextContains('[role="alert"]', 'Réessayez dans quelques minutes');
        static::assertSelectorTextSame('#contact_message', self::QUESTION['message']);

        $this->client->request('GET', '/contact');
        static::assertResponseStatusCodeSame(200);
    }

    public function testWhenTheEmailFailsTheVisitorKeepsTheirTextAndTheLogsHaveNothingOfIt(): void
    {
        $logger = new class extends AbstractLogger {
            /** @var list<string> */
            public array $records = [];

            #[\Override]
            public function log(mixed $level, string|\Stringable $message, array $context = []): void
            {
                $this->records[] = (string) $message . ' ' . json_encode($context, \JSON_THROW_ON_ERROR);
            }
        };
        $mailer = static::createStub(MailerInterface::class);
        $mailer->method('send')->willThrowException(new TransportException('camille@example.com is not valid'));
        $translator = static::getContainer()->get(TranslatorInterface::class);
        static::assertInstanceOf(TranslatorInterface::class, $translator);
        static::getContainer()->set(
            ContactMailer::class,
            new ContactMailer($mailer, $translator, $logger, 'contact@test.example'),
        );

        $this->send(self::QUESTION);

        static::assertResponseStatusCodeSame(503);
        static::assertSelectorTextContains('[role="alert"]', 'en raison d’un problème technique');
        static::assertInputValueSame('contact[name]', self::QUESTION['name']);
        static::assertSelectorTextSame('#contact_message', self::QUESTION['message']);
        static::assertCount(1, $logger->records);
        static::assertStringContainsString('TransportException', $logger->records[0]);
        static::assertStringNotContainsStringIgnoringCase('camille', $logger->records[0]);
    }
}
