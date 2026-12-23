<?php

declare(strict_types=1);

namespace App\DataFixtures;

use App\Entity\Club;
use App\Entity\ClubLogo;
use Doctrine\Bundle\FixturesBundle\Fixture;
use Doctrine\Persistence\ObjectManager;

/** Made-up clubs. The one in Brest is far from the record areas: the map must not zoom out for it. */
final class ClubFixtures extends Fixture
{
    /** The names, which are also the references for the other fixtures. */
    public const string MAZURES = 'Voile du Vieux Moulin';
    public const string BAIRON = 'Cercle nautique de Bairon';
    public const string BREST = 'Club du Goulet';

    /** Two sails, in PNG. */
    private const string LOGO = 'iVBORw0KGgoAAAANSUhEUgAAAMAAAADAAgMAAAAvsoSUAAAADFBMVEX///8LP6jXGCoAAADCVP/GAAABSElEQVR42u3YsbXDMAiF4ahgBO2TJdiHUSg5TPmK+ORZiW3AElW4NV/zlzwetVrtF/YM3rd0AOmgpwMMgpYOIB30dIDZoEUBpIOeDjAbtCiAdNDTAb4ARQFHqoYAbEDSQN+AhgEFIt0DHKgaAfAGEgUaiHQTkD/SC3AKaDsgKQB2QP2RNkAZAPeAE0AbgESBuqv6QR8BrQc4Ao4C8Ua6DdRb1Q36J6AoYGek+0Cckd5AFwP4BuSLNAHYF+kfyFLQDoAuBXAEKArYVdUJ8AjIQtAOgYYBeSJNAfZU9QE8BhIF6ok0B8gRaQC8CvQzII5Ic0AdkUZAawCcA14D+jkQO9IIdAloV4BWALgCHAViVp0Fala1QbsGFAVsRZoGYkX6BDoP0ABkRJoHbET6AjILugV0FqAJ/J+a2m8PHXsWKFDgGNRqtVrW/gD6hAluHem+OgAAAABJRU5ErkJggg==';

    #[\Override]
    public function load(ObjectManager $manager): void
    {
        $mazures = $this->club($manager, self::MAZURES, 'Les Mazures', 4.6035, 49.8745);
        $mazures->changeLogo(new ClubLogo((string) base64_decode(self::LOGO, strict: true), 'image/png'));
        $this->club($manager, self::BAIRON, 'Bairon-et-ses-Environs', 4.7712, 49.5372);
        $this->club($manager, self::BREST, 'Brest', -4.4861, 48.3829);
        $manager->flush();
    }

    private function club(ObjectManager $manager, string $name, string $town, float $longitude, float $latitude): Club
    {
        $club = new Club($name, $town, ['type' => 'Point', 'coordinates' => [$longitude, $latitude]]);
        $manager->persist($club);
        $this->addReference($name, $club);

        return $club;
    }
}
