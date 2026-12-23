<?php

declare(strict_types=1);

namespace App\Contact;

use Psr\Log\LoggerInterface;
use Symfony\Bridge\Twig\Mime\TemplatedEmail;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;
use Symfony\Component\Mailer\MailerInterface;
use Symfony\Contracts\Translation\TranslatorInterface;

/** Sends a contact message to the CDV (ADR 0030). A reply goes to the visitor. */
final readonly class ContactMailer
{
    public function __construct(
        private MailerInterface $mailer,
        private TranslatorInterface $translator,
        private LoggerInterface $logger,
        #[Autowire(env: 'CONTACT_EMAIL')]
        private string $recipient,
    ) {}

    /** False when the mail provider refuses the message, or doesn't answer. */
    public function send(ContactMessage $message): bool
    {
        $subject = $message->subject ?? ContactSubject::Other;
        $about = match ($subject) {
            ContactSubject::Club => $message->clubName,
            ContactSubject::Water => $message->waterName,
            default => $message->organisation,
        };

        $email = new TemplatedEmail()
            ->to($this->recipient)
            ->replyTo((string) $message->email)
            ->subject($this->translator->trans('contact.email.title', [
                '%subject%' => $this->translator->trans($subject->labelKey()),
                '%about%' => $about ?? $message->name,
            ]))
            ->textTemplate('email/contact.txt.twig')
            ->context(['message' => $message, 'subject' => $subject]);

        try {
            $this->mailer->send($email);
        } catch (TransportExceptionInterface $exception) {
            // Only the class: the text of the exception can contain the address of the visitor.
            $this->logger->error('A contact message was not sent: {class}.', ['class' => $exception::class]);

            return false;
        }

        return true;
    }
}
