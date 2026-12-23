<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Entity\ClubLogo;
use App\Tests\Support\AdminClubTestCase;
use PHPUnit\Framework\Attributes\CoversNothing;
use PHPUnit\Framework\Attributes\DataProvider;

#[CoversNothing]
final class AdminClubLogoTest extends AdminClubTestCase
{
    private const string PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

    /** @var list<string> */
    private array $files = [];

    #[\Override]
    protected function tearDown(): void
    {
        array_map(unlink(...), $this->files);
        parent::tearDown();
    }

    public function testTheLogoIsReplacedThenRemoved(): void
    {
        $this->create(['logo][file' => $this->file(self::png())]);
        static::assertResponseRedirects();
        $logo = self::club()->logo;
        static::assertSame('image/png', $logo?->type);
        static::assertSame(self::png(), $logo->content());
        $this->client->request('GET', $this->path('edit'));
        static::assertSelectorExists(\sprintf('img[src="/logos/%s"]', $logo->id->toRfc4122()));

        // Without a file, the logo stays.
        $this->edit(['town' => 'Fumay']);
        static::assertTrue($logo->id->equals(self::club()->logo?->id));

        // The new file wins over the checkbox.
        $this->edit(['logo][file' => $this->file(self::png() . 'other'), 'logo][isRemoved' => true]);
        static::assertSame(self::png() . 'other', self::club()->logo?->content());
        static::assertNull(self::entityManager()->find(ClubLogo::class, $logo->id));

        $current = self::club()->logo?->id;
        $this->edit(['logo][isRemoved' => true]);
        static::assertNull(self::club()->logo);
        static::assertNull(self::entityManager()->find(ClubLogo::class, $current));
    }

    public function testTheFormShowsTheSavedLogoAfterAnError(): void
    {
        $this->create(['logo][file' => $this->file(self::png())]);
        $logo = self::club()->logo?->id->toRfc4122();

        $this->edit(['town' => '', 'logo][file' => $this->file(self::png() . 'other')]);

        static::assertResponseIsUnprocessable();
        static::assertSelectorExists(\sprintf('img[src="/logos/%s"]', $logo));
    }

    public function testDeletingTheClubDeletesItsLogo(): void
    {
        $this->create(['logo][file' => $this->file(self::png())]);
        $logo = self::club()->logo?->id;
        $path = $this->path('delete');
        $crawler = $this->client->request('GET', '/admin/clubs');

        $this->client->request('POST', $path, [
            'token' => $crawler->filter('#action-confirmation-form input[name="token"]')->attr('value'),
        ]);

        static::assertResponseRedirects();
        static::assertNull(self::entityManager()->find(ClubLogo::class, $logo));
    }

    #[DataProvider('invalidLogos')]
    public function testAnInvalidLogoIsRefusedInFrench(string $content, string $message): void
    {
        $this->create(['logo][file' => $this->file(self::png())]);
        $logo = self::club()->logo?->id;

        $this->edit(['logo][file' => $this->file($content)]);

        static::assertResponseIsUnprocessable();
        static::assertSelectorTextSame('.invalid-feedback', $message);
        static::assertTrue($logo?->equals(self::club()->logo?->id));
    }

    /** @return iterable<string, array{string, string}> */
    public static function invalidLogos(): iterable
    {
        $type = 'Le logo doit être une image PNG, JPEG ou WebP.';
        yield 'a text' => ['logo', $type];
        yield 'an SVG' => ['<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>', $type];
        yield 'a GIF' => ["GIF89a\x01\x00\x01\x00\x00\x00\x00;", $type];
        yield 'too large' => [
            str_pad(self::png(), length: 1_000_001, pad_string: "\0"),
            'Le logo ne doit pas dépasser 1 Mo.',
        ];
    }

    private static function png(): string
    {
        return (string) base64_decode(self::PNG, strict: true);
    }

    private function file(string $content): string
    {
        $path = (string) tempnam(sys_get_temp_dir(), prefix: 'logo');
        file_put_contents($path, $content);
        $this->files[] = $path;

        return $path;
    }
}
