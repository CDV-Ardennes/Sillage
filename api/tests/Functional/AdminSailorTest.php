<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Tests\Support\AdminTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Component\PropertyAccess\PropertyAccessorInterface;

#[CoversNothing]
final class AdminSailorTest extends AdminTestCase
{
    #[\Override]
    protected function setUp(): void
    {
        parent::setUp();
        $this->logIn();
    }

    #[DataProvider('newNicknames')]
    public function testANicknameCanChange(string $nickname, string $expected): void
    {
        $this->edit(self::DOMINIQUE, ['nickname' => $nickname]);

        static::assertResponseRedirects();
        static::assertSame($expected, self::sailor(self::DOMINIQUE)->nickname);
    }

    /** @return iterable<string, array{string, string}> */
    public static function newNicknames(): iterable
    {
        yield 'another one' => ['Embruns', 'Embruns'];
        yield 'spaces around' => [' Embruns ', 'Embruns'];
        yield 'another case only' => ['DOMINIQUE', 'DOMINIQUE'];
    }

    #[DataProvider('invalidNicknames')]
    public function testANicknameFollowsTheRulesOfTheApp(string $nickname, string $message): void
    {
        $this->edit(self::DOMINIQUE, ['nickname' => $nickname]);

        static::assertResponseIsUnprocessable();
        static::assertSelectorTextSame('.invalid-feedback', $message);
        static::assertSame('Dominique', self::sailor(self::DOMINIQUE)->nickname);
    }

    /** @return iterable<string, array{string, string}> */
    public static function invalidNicknames(): iterable
    {
        yield 'already used' => ['camille', 'Ce pseudo est déjà utilisé.'];
        yield 'empty' => ['', 'Cette valeur ne doit pas être vide.'];
        yield 'too short' => ['ab', 'Cette chaîne est trop courte. Elle doit contenir au minimum 3 caractères.'];
    }

    public function testAnAdminGivesAndRemovesTheAccess(): void
    {
        $this->edit(self::DOMINIQUE, ['isAdmin' => true]);
        static::assertTrue(self::sailor(self::DOMINIQUE)->isAdmin);

        $this->edit(self::DOMINIQUE, ['isAdmin' => false]);
        static::assertFalse(self::sailor(self::DOMINIQUE)->isAdmin);
    }

    public function testAdminsCannotRemoveTheirOwnAccess(): void
    {
        $crawler = $this->client->request('GET', $this->path(self::CAMILLE));
        static::assertSelectorExists('input[name="User[isAdmin]"][disabled]');

        // A browser doesn't send a disabled checkbox. The nickname changes, not the access.
        $form = $crawler->filter('form[name="User"]')->form();
        $form['User[nickname]'] = 'Embruns';
        $this->client->submit($form);

        static::assertSame('Embruns', self::sailor(self::CAMILLE)->nickname);
        static::assertTrue(self::sailor(self::CAMILLE)->isAdmin);
    }

    public function testTheSwitchOfEasyAdminCannotChangeTheAccess(): void
    {
        // EasyAdmin has a request that writes one property of an entity, without the form and its rules.
        $propertyAccessor = static::getContainer()->get('property_accessor');
        static::assertInstanceOf(PropertyAccessorInterface::class, $propertyAccessor);

        static::assertFalse($propertyAccessor->isWritable(self::sailor(self::CAMILLE), 'isAdmin'));
    }

    /** @param array<string, string|bool> $values */
    private function edit(string $subject, array $values): void
    {
        $this->submitForm($this->path($subject), 'User', $values);
    }

    private function path(string $subject): string
    {
        return \sprintf('/admin/marins/%s/edit', self::sailor($subject)->id->toRfc4122());
    }
}
