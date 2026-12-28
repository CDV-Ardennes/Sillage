<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Tests\Support\FakeOidcProvider;
use App\Tests\Support\ProfileTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;
use PHPUnit\Framework\Attributes\DataProvider;

#[CoversNothing]
final class NicknameTest extends ProfileTestCase
{
    #[DataProvider('sameNicknames')]
    public function testANicknameIsUnique(string $first, string $second): void
    {
        $this->send('POST', $first);
        static::assertResponseStatusCodeSame(201);

        $this->send('POST', $second, self::DOMINIQUE);
        $this->assertViolation('Ce pseudo est déjà utilisé.');

        $this->send('POST', 'Dominique', self::DOMINIQUE);
        $this->send('PATCH', $second, self::DOMINIQUE);
        $this->assertViolation('Ce pseudo est déjà utilisé.');
    }

    /** @return iterable<string, array{string, string}> */
    public static function sameNicknames(): iterable
    {
        yield 'same' => ['Yohan', 'Yohan'];
        yield 'another case' => ['Yohan', 'yohan'];
        yield 'another case of an accented letter' => ['Éole', 'éole'];
        yield 'another Unicode form of an accented letter' => ['Éole', "E\u{301}ole"];
        yield 'spaces around' => ['Yohan', ' Yohan '];
    }

    #[DataProvider('invalidNicknames')]
    public function testANicknameFollowsTheRules(string $nickname, string $message): void
    {
        $this->send('POST', $nickname);
        $this->assertViolation($message);

        $this->send('GET');
        static::assertResponseStatusCodeSame(404);
    }

    /** @return iterable<string, array{string, string}> */
    public static function invalidNicknames(): iterable
    {
        $characters = "Un pseudo ne peut contenir que des lettres, des chiffres, des espaces, «\u{A0}-\u{A0}» et «\u{A0}_\u{A0}».";

        yield 'empty' => ['', 'Cette valeur ne doit pas être vide.'];
        yield 'only spaces' => ['    ', 'Cette valeur ne doit pas être vide.'];
        yield 'too short once trimmed' => [
            ' ab ',
            'Cette chaîne est trop courte. Elle doit contenir au minimum 3 caractères.',
        ];
        yield 'too long' => [
            str_repeat('a', times: 25),
            'Cette chaîne est trop longue. Elle doit contenir au maximum 24 caractères.',
        ];
        yield 'an address' => ['a@example.com', $characters];
        yield 'an emoji' => ['Camille ⛵', $characters];
        yield 'a line break' => ["Camille\nM", $characters];
        yield 'a Cyrillic letter that looks like a Latin one' => ["Yoh\u{430}n", $characters];
    }

    #[DataProvider('validNicknames')]
    public function testANicknameCanHave(string $nickname): void
    {
        $this->send('POST', $nickname);

        static::assertResponseStatusCodeSame(201);
        static::assertJsonContains(['nickname' => $nickname]);
    }

    /** @return iterable<string, array{string}> */
    public static function validNicknames(): iterable
    {
        yield '3 characters' => ['Éva'];
        yield '24 characters' => [str_repeat('é', times: 24)];
        yield 'every kind of character' => ['Zoë l_Œil-de-mer 08'];
        yield 'letters with a longer lowercase' => [str_repeat('İ', times: 24)];
    }

    public function testTheNicknameIsRequired(): void
    {
        foreach ([[], ['nickname' => null], ['nickname' => 12]] as $body) {
            static::createClient()->request('POST', '/api/me', [
                'auth_bearer' => FakeOidcProvider::accessToken(self::CAMILLE),
                'headers' => ['Content-Type' => 'application/ld+json'],
                'json' => $body,
            ]);

            static::assertResponseStatusCodeSame(422);
        }
    }

    private function assertViolation(string $message): void
    {
        static::assertResponseStatusCodeSame(422);
        static::assertJsonContains(['violations' => [['propertyPath' => 'nickname', 'message' => $message]]]);
    }
}
