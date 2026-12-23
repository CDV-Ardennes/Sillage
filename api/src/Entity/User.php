<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\UserRepository;
use App\Validator\Nickname;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Uid\Uuid;
use Symfony\Component\Uid\UuidV7;

use function Symfony\Component\Clock\now;
use function Symfony\Component\String\u;

/** The profile of a sailor. Coupée keeps their name and their email, Sillage doesn't (ADR 0014). */
#[ORM\Entity(repositoryClass: UserRepository::class)]
#[ORM\Table(name: 'app_user')]
#[ORM\UniqueConstraint(name: self::UNIQUE_SUBJECT, columns: ['coupee_subject'])]
#[ORM\UniqueConstraint(name: self::UNIQUE_NICKNAME, columns: ['nickname_canonical'])]
class User
{
    public const string UNIQUE_SUBJECT = 'uniq_app_user_coupee_subject';
    public const string UNIQUE_NICKNAME = 'uniq_app_user_nickname';

    #[ORM\Id]
    #[ORM\Column(type: 'uuid')]
    public private(set) Uuid $id;

    /** The "sub" claim of Coupée. Never sent by the API. */
    #[ORM\Column(length: 255)]
    public private(set) string $coupeeSubject;

    /** The API checks the nickname in its DTOs. This constraint is for the admin, which validates the entity. */
    #[ORM\Column(length: 24)]
    #[Nickname]
    public private(set) string $nickname;

    /** Longer than the nickname: the lowercase of some letters has two characters. */
    #[ORM\Column(length: 48)]
    public private(set) string $nicknameCanonical;

    #[ORM\Column(type: Types::DATETIMETZ_IMMUTABLE)]
    public private(set) \DateTimeImmutable $createdAt;

    /** One club at most (ADR 0029). The sailor stays when it is deleted. */
    #[ORM\ManyToOne]
    #[ORM\JoinColumn(onDelete: 'SET NULL')]
    public private(set) ?Club $club = null;

    /** Not used: the previous release reads this column. The next release drops it (ADR 0016, 0026). */
    #[ORM\Column(options: ['default' => false])]
    public private(set) bool $isAdmin = false;

    public function __construct(string $coupeeSubject, string $nickname)
    {
        $this->id = new UuidV7();
        $this->coupeeSubject = $coupeeSubject;
        $this->createdAt = now();
        $this->rename($nickname);
    }

    public function rename(string $nickname): void
    {
        $this->nickname = $nickname;
        $this->nicknameCanonical = self::canonicalize($nickname);
    }

    /** Replaces the former club. */
    public function join(Club $club): void
    {
        $this->club = $club;
    }

    public function leaveClub(): void
    {
        $this->club = null;
    }

    /** Two nicknames with the same canonical form are the same for the sailors. */
    public static function canonicalize(string $nickname): string
    {
        return u($nickname)->lower()->toString();
    }
}
