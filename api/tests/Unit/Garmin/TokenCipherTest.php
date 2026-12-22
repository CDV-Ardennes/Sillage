<?php

declare(strict_types=1);

namespace App\Tests\Unit\Garmin;

use App\Garmin\TokenCipher;
use App\Garmin\Tokens;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Uid\UuidV7;

#[CoversClass(TokenCipher::class)]
final class TokenCipherTest extends TestCase
{
    public function testItReadsWhatItEncrypts(): void
    {
        $id = new UuidV7();
        $encrypted = self::cipher()->encrypt(self::tokens(), $id);

        static::assertSame('access', self::cipher()->decrypt($encrypted->accessToken, $id));
        static::assertSame('refresh', self::cipher()->decrypt($encrypted->refreshToken, $id));
    }

    public function testATokenIsTiedToItsConnection(): void
    {
        $encrypted = self::cipher()->encrypt(self::tokens(), new UuidV7());

        $this->expectException(\RuntimeException::class);
        self::cipher()->decrypt($encrypted->accessToken, new UuidV7());
    }

    public function testAnotherKeyDoesNotRead(): void
    {
        $id = new UuidV7();
        $encrypted = self::cipher()->encrypt(self::tokens(), $id);

        $this->expectException(\RuntimeException::class);
        self::cipher('b')->decrypt($encrypted->accessToken, $id);
    }

    public function testTheKeyMustHaveTheRightLength(): void
    {
        $this->expectException(\LogicException::class);
        new TokenCipher('')->encrypt(self::tokens(), new UuidV7());
    }

    private static function cipher(string $digit = 'a'): TokenCipher
    {
        return new TokenCipher(str_repeat($digit, times: 64));
    }

    private static function tokens(): Tokens
    {
        return new Tokens('access', 'refresh', new \DateTimeImmutable(), new \DateTimeImmutable());
    }
}
