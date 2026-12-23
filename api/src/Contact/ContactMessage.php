<?php

declare(strict_types=1);

namespace App\Contact;

use Symfony\Component\Validator\Constraints as Assert;

/** What the visitor writes in the contact form. It is sent by email, and never stored (ADR 0030). */
final class ContactMessage
{
    #[Assert\NotBlank(normalizer: 'trim')]
    #[Assert\Length(max: 100)]
    public ?string $name = null;

    // The mailer refuses an address that the default mode accepts.
    #[Assert\NotBlank(normalizer: 'trim')]
    #[Assert\Length(max: 180)]
    #[Assert\Email(mode: Assert\Email::VALIDATION_MODE_STRICT)]
    public ?string $email = null;

    #[Assert\NotNull(message: 'Choose a subject.')]
    public ?ContactSubject $subject = null;

    /** Absent for a club, which has its own field. */
    #[Assert\Length(max: 150, groups: ['zone', 'federation', 'question', 'probleme', 'autre'])]
    public ?string $organisation = null;

    #[Assert\NotBlank(normalizer: 'trim', groups: ['club'])]
    #[Assert\Length(max: 150, groups: ['club'])]
    public ?string $clubName = null;

    #[Assert\NotBlank(normalizer: 'trim', groups: ['club'])]
    #[Assert\Length(max: 100, groups: ['club'])]
    public ?string $clubTown = null;

    #[Assert\NotBlank(normalizer: 'trim', groups: ['zone'])]
    #[Assert\Length(max: 150, groups: ['zone'])]
    public ?string $waterName = null;

    /** The limits of the area, or the lines of the course. */
    #[Assert\NotBlank(normalizer: 'trim', groups: ['zone'])]
    #[Assert\Length(max: 5000, groups: ['zone'])]
    public ?string $limits = null;

    /** The fields of a club, an area or a course already say what the visitor asks for. */
    #[Assert\NotBlank(normalizer: 'trim', groups: ['federation', 'question', 'probleme', 'autre'])]
    #[Assert\Length(max: 5000)]
    public ?string $message = null;
}
