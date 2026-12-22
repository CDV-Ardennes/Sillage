<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use ApiPlatform\Validator\Exception\ValidationException;
use App\Entity\User;
use App\State\ProfileWriter;
use Doctrine\ORM\EntityManagerInterface;
use PHPUnit\Framework\Attributes\CoversClass;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

/** Two requests at the same time: both pass the validation, and the second one reaches the database too late. */
#[CoversClass(ProfileWriter::class)]
final class ProfileWriterTest extends KernelTestCase
{
    private ProfileWriter $writer;

    #[\Override]
    protected function setUp(): void
    {
        $entityManager = static::getContainer()->get(EntityManagerInterface::class);
        static::assertInstanceOf(EntityManagerInterface::class, $entityManager);
        $entityManager->createQueryBuilder()->delete(User::class, 'u')->getQuery()->execute();

        $writer = static::getContainer()->get(ProfileWriter::class);
        static::assertInstanceOf(ProfileWriter::class, $writer);
        $this->writer = $writer;
        $this->writer->save(new User('camille', 'Camille'));
    }

    public function testANicknameTakenMeanwhileIsAViolation(): void
    {
        try {
            $this->writer->save(new User('dominique', 'camille'));
            static::fail('The nickname is already used.');
        } catch (ValidationException $exception) {
            $violation = $exception->getConstraintViolationList()->get(0);
            static::assertSame('nickname', $violation->getPropertyPath());
            static::assertSame('Ce pseudo est déjà utilisé.', $violation->getMessage());
        }
    }

    public function testAProfileCreatedMeanwhileIsAConflict(): void
    {
        $this->expectException(ConflictHttpException::class);

        $this->writer->save(new User('camille', 'Embruns'));
    }
}
