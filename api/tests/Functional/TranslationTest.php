<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use PHPUnit\Framework\Attributes\CoversNothing;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\Validator\Constraints\NotBlank;
use Symfony\Component\Validator\Validator\ValidatorInterface;
use Symfony\Contracts\Translation\LocaleAwareInterface;

#[CoversNothing]
final class TranslationTest extends KernelTestCase
{
    public function testFrenchIsTheDefaultLocale(): void
    {
        $translator = static::getContainer()->get('translator');

        static::assertInstanceOf(LocaleAwareInterface::class, $translator);
        static::assertSame('fr', $translator->getLocale());
    }

    public function testViolationMessagesAreInFrench(): void
    {
        $validator = static::getContainer()->get(ValidatorInterface::class);
        static::assertInstanceOf(ValidatorInterface::class, $validator);

        $violations = $validator->validate('', new NotBlank());

        static::assertCount(1, $violations);
        static::assertSame('Cette valeur ne doit pas être vide.', $violations->get(0)->getMessage());
    }
}
