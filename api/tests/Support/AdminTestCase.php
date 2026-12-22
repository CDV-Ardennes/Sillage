<?php

declare(strict_types=1);

namespace App\Tests\Support;

use App\Entity\BoatType;
use App\Entity\RecordArea;
use App\Entity\SpeedSession;
use App\Entity\User;
use App\Security\AdminUser;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\Uid\UuidV7;

/**
 * Opens the admin as Camille, who is an admin. Dominique is a sailor without the access. Each test runs in a
 * transaction, which is rolled back.
 */
abstract class AdminTestCase extends WebTestCase
{
    protected const string CAMILLE = '5b0c5f0e-camille';
    protected const string DOMINIQUE = '7d1e6a1f-dominique';

    /** The west side of the square of outline(). Its width is about 1,430 m. */
    protected const float WEST = 5.0;
    protected const float LATITUDE = 50.0;

    protected KernelBrowser $client;

    #[\Override]
    protected function setUp(): void
    {
        $this->client = static::createClient();
        // One kernel for the whole test, so that the requests run in its transaction.
        $this->client->disableReboot();
        $entityManager = self::entityManager();
        $entityManager->getConnection()->beginTransaction();
        $entityManager->createQueryBuilder()->delete(User::class, 'u')->getQuery()->execute();

        $camille = new User(self::CAMILLE, 'Camille');
        $camille->grantAdmin();
        $entityManager->persist($camille);
        $entityManager->persist(new User(self::DOMINIQUE, 'Dominique'));
        $entityManager->flush();
    }

    #[\Override]
    protected function tearDown(): void
    {
        self::entityManager()->getConnection()->rollBack();
        parent::tearDown();
    }

    protected static function entityManager(): EntityManagerInterface
    {
        $entityManager = static::getContainer()->get(EntityManagerInterface::class);
        static::assertInstanceOf(EntityManagerInterface::class, $entityManager);

        return $entityManager;
    }

    /** @param non-empty-string $subject */
    protected function logIn(string $subject = self::CAMILLE, bool $isAdmin = true): void
    {
        $this->client->loginUser(new AdminUser($subject, $isAdmin), 'admin');
    }

    protected static function sailor(string $subject): User
    {
        self::entityManager()->clear();
        $user = self::entityManager()->getRepository(User::class)->findOneBy(['coupeeSubject' => $subject]);
        static::assertInstanceOf(User::class, $user);

        return $user;
    }

    protected static function area(string $name): ?RecordArea
    {
        self::entityManager()->clear();

        return self::entityManager()->getRepository(RecordArea::class)->findOneBy(['name' => $name]);
    }

    /** A session of 40 s to the east at 5 m/s, which starts 100 m after the given longitude. */
    protected static function session(string $subject, float $west = self::WEST): SpeedSession
    {
        $start = new \DateTimeImmutable('2026-12-01 14:00:00');
        $fixes = [];
        for ($second = 0; $second <= 40; ++$second) {
            $fixes[] = [
                'time' => ($start->getTimestamp() + $second) * 1000,
                'latitude' => self::LATITUDE,
                'longitude' => $west + ((100 + (5 * $second)) / 71_555),
                'speed' => 5.0,
                'accuracy' => 4.0,
            ];
        }

        $session = new SpeedSession(
            new UuidV7(),
            self::sailor($subject),
            BoatType::Windfoil,
            $start,
            $start->modify('+40 seconds'),
            9.72,
            null,
            null,
            null,
            $fixes,
        );
        self::entityManager()->persist($session);
        self::entityManager()->flush();

        return $session;
    }

    protected static function outline(float $west = self::WEST): string
    {
        $east = $west + 0.02;
        [$south, $north] = [self::LATITUDE - 0.01, self::LATITUDE + 0.01];

        return json_encode(
            [
                'type' => 'Polygon',
                'coordinates' => [[
                    [$west, $south],
                    [$east, $south],
                    [$east, $north],
                    [$west, $north],
                    [$west, $south],
                ]],
            ],
            \JSON_THROW_ON_ERROR,
        );
    }

    /**
     * Fills the form of a page, and sends it.
     *
     * @param array<string, string|bool> $values
     */
    protected function submitForm(string $path, string $entity, array $values): void
    {
        $form = $this->client
            ->request('GET', $path)
            ->filter(\sprintf('form[name="%s"]', $entity))
            ->form();
        $fields = [];
        foreach ($values as $field => $value) {
            $fields[\sprintf('%s[%s]', $entity, $field)] = $value;
        }

        $this->client->submit($form, $fields);
    }

    protected static function assertRefused(): void
    {
        static::assertResponseStatusCodeSame(403);
        static::assertSelectorTextSame('h1', 'Accès refusé');
        static::assertSelectorExists('a:contains("Se déconnecter")');
    }
}
