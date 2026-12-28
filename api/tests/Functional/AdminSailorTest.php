<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Entity\Club;
use App\Entity\User;
use App\Tests\Support\AdminTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;
use PHPUnit\Framework\Attributes\DataProvider;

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
        self::entityManager()->persist(new User('alix', 'Alix'));
        self::entityManager()->flush();

        $this->edit(self::DOMINIQUE, ['nickname' => $nickname]);

        static::assertResponseIsUnprocessable();
        static::assertSelectorTextSame('.invalid-feedback', $message);
        static::assertSame('Dominique', self::sailor(self::DOMINIQUE)->nickname);
    }

    /** @return iterable<string, array{string, string}> */
    public static function invalidNicknames(): iterable
    {
        yield 'already used' => ['alix', 'Ce pseudo est déjà utilisé.'];
        yield 'empty' => ['', 'Cette valeur ne doit pas être vide.'];
        yield 'too short' => ['ab', 'Cette chaîne est trop courte. Elle doit contenir au minimum 3 caractères.'];
    }

    public function testTheClubCanChangeOrBeRemoved(): void
    {
        $club = new Club('Voiles de Meuse', 'Givet', ['type' => 'Point', 'coordinates' => [4.8237, 50.1364]]);
        self::entityManager()->persist($club);
        self::entityManager()->flush();

        $this->edit(self::DOMINIQUE, ['club' => $club->id->toRfc4122()]);
        static::assertResponseRedirects();
        static::assertTrue($club->id->equals(self::sailor(self::DOMINIQUE)->club?->id));
        $this->client->request('GET', '/admin/voileux');
        static::assertSelectorTextSame('td[data-column="club"]', 'Voiles de Meuse');
        $this->client->request('GET', $this->path(self::DOMINIQUE));
        static::assertSelectorTextSame('select[name="User[club]"] option[value=""]', 'Aucun club');

        $this->edit(self::DOMINIQUE, ['club' => '']);
        static::assertResponseRedirects();
        static::assertNull(self::sailor(self::DOMINIQUE)->club);
    }

    /** @param array<string, string|bool> $values */
    private function edit(string $subject, array $values): void
    {
        $this->submitForm($this->path($subject), 'User', $values);
    }

    private function path(string $subject): string
    {
        return \sprintf('/admin/voileux/%s/edit', self::sailor($subject)->id->toRfc4122());
    }
}
