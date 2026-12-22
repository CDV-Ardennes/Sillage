<?php

declare(strict_types=1);

namespace App\Command;

use App\Repository\UserRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\Console\Attribute\Argument;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Style\SymfonyStyle;

/** The first admin gets the access with this command. The admins then give it to the others in the admin (ADR 0024). */
#[AsCommand('app:admin:grant', 'Give a sailor the access to the admin')]
final readonly class GrantAdminCommand
{
    public function __construct(
        private UserRepository $users,
        private EntityManagerInterface $entityManager,
    ) {}

    public function __invoke(
        SymfonyStyle $io,
        #[Argument('Nickname of the sailor, who created their profile in the mobile app')]
        string $nickname,
    ): int {
        $user = $this->users->findOneByNickname($nickname);
        if (null === $user) {
            $io->error('There is no sailor with this nickname.');

            return Command::FAILURE;
        }

        $user->grantAdmin();
        $this->entityManager->flush();
        $io->success(\sprintf('%s can open the admin.', $user->nickname));

        return Command::SUCCESS;
    }
}
