<?php

declare(strict_types=1);

namespace App\DataFixtures;

use App\Entity\Admin;
use Doctrine\Bundle\FixturesBundle\Fixture;
use Doctrine\Persistence\ObjectManager;

/** Opens the admin with /admin/_dev/connexion/camille@example.com, in the dev environment (ADR 0024). */
final class AdminFixtures extends Fixture
{
    #[\Override]
    public function load(ObjectManager $manager): void
    {
        $manager->persist(new Admin('camille@example.com'));
        $manager->flush();
    }
}
