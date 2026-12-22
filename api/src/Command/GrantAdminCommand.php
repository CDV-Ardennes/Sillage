<?php

declare(strict_types=1);

namespace App\Command;

use App\Entity\Admin;
use App\Repository\AdminRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\Console\Attribute\Argument;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Style\SymfonyStyle;
use Symfony\Component\Validator\Validator\ValidatorInterface;

/** The first admin gets the access with this command. The admins then give it to the others in the admin (ADR 0026). */
#[AsCommand('app:admin:grant', 'Give an email the access to the admin')]
final readonly class GrantAdminCommand
{
    public function __construct(
        private AdminRepository $admins,
        private EntityManagerInterface $entityManager,
        private ValidatorInterface $validator,
    ) {}

    public function __invoke(
        SymfonyStyle $io,
        #[Argument('Email of the Coupée account, which may not exist yet')]
        string $email,
    ): int {
        $admin = $this->admins->findOneByEmail($email);
        if (null === $admin) {
            $admin = new Admin($email);
            $violations = $this->validator->validate($admin);
            if (0 < $violations->count()) {
                $io->error((string) $violations->get(0)->getMessage());

                return Command::FAILURE;
            }

            $this->entityManager->persist($admin);
            $this->entityManager->flush();
        }

        $io->success(\sprintf('%s can open the admin.', $admin->email));

        return Command::SUCCESS;
    }
}
