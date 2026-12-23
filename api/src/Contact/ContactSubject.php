<?php

declare(strict_types=1);

namespace App\Contact;

/**
 * The subject of a contact message (ADR 0030). The values are those of the query parameter "sujet" of the form, and the
 * validation groups of the fields that a subject needs.
 */
enum ContactSubject: string
{
    case Club = 'club';
    /** A record area or a course. */
    case Water = 'zone';
    case Federation = 'federation';
    case Question = 'question';
    case Problem = 'probleme';
    case Other = 'autre';

    public function labelKey(): string
    {
        return 'contact.subject.' . $this->value;
    }
}
