<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\AdminRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Bridge\Doctrine\Validator\Constraints\UniqueEntity;
use Symfony\Component\Uid\Uuid;
use Symfony\Component\Uid\UuidV7;
use Symfony\Component\Validator\Constraints as Assert;

use function Symfony\Component\Clock\now;
use function Symfony\Component\String\u;

/**
 * The email of a Coupée account that opens the admin (ADR 0026). The person needs no profile of sailor, and may not have
 * logged in yet.
 */
#[ORM\Entity(repositoryClass: AdminRepository::class)]
#[ORM\UniqueConstraint(name: 'uniq_admin_email', columns: ['email'])]
#[UniqueEntity('email', message: 'This email already has the access.')]
class Admin
{
    #[ORM\Id]
    #[ORM\Column(type: 'uuid')]
    public private(set) Uuid $id;

    #[ORM\Column(length: 255)]
    #[Assert\NotBlank]
    #[Assert\Email]
    #[Assert\Length(max: 255)]
    public private(set) string $email;

    #[ORM\Column(type: Types::DATETIMETZ_IMMUTABLE)]
    public private(set) \DateTimeImmutable $createdAt;

    public function __construct(string $email)
    {
        $this->id = new UuidV7();
        $this->createdAt = now();
        $this->changeEmail($email);
    }

    public function changeEmail(string $email): void
    {
        $this->email = self::canonicalize($email);
    }

    /** Coupée keeps the emails in lowercase. A person can type theirs in another case. */
    public static function canonicalize(string $email): string
    {
        return u($email)->trim()->lower()->toString();
    }
}
