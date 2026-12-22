<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Command\ComputeAreaBestsCommand;
use App\Tests\Support\RankingTestCase;
use PHPUnit\Framework\Attributes\CoversClass;
use Symfony\Bundle\FrameworkBundle\Console\Application;
use Symfony\Component\Console\Tester\CommandTester;
use Symfony\Component\Uid\Uuid;

#[CoversClass(ComputeAreaBestsCommand::class)]
final class ComputeAreaBestsCommandTest extends RankingTestCase
{
    public function testTheSessionsThatWereThereBeforeAnAreaGetTheirBests(): void
    {
        $this->upload(['fixes' => self::sail(3_000, 5, 41)]);
        $area = $this->createArea(self::WEST + 0.03, self::WEST + 0.06);
        static::assertSame([], $this->lines(['area' => $area]));

        static::assertStringContainsString('1 session(s) computed.', $this->execute());

        static::assertSame([['Camille', 9.72]], $this->lines(['area' => $area]));
        // Nothing is left to do, even for a session without any best speed in the area.
        static::assertStringContainsString('0 session(s) computed.', $this->execute());
    }

    public function testAnAreaThatChangedIsComputedAgain(): void
    {
        $this->upload(['fixes' => self::sail(100, 5, 41)]);
        $this->upload(['fixes' => self::sail(3_000, 5, 41)], self::SECOND, self::DOMINIQUE);
        static::assertSame([['Camille', 9.72]], $this->lines(['area' => $this->areaId]));

        self::entityManager()
            ->getConnection()
            ->executeStatement('UPDATE record_area SET polygon = ST_GeomFromGeoJSON(:polygon)::geography WHERE id = :id', [
                'polygon' => json_encode(self::rectangle(self::WEST + 0.03, self::WEST + 0.06), \JSON_THROW_ON_ERROR),
                'id' => $this->areaId,
            ]);
        $this->execute(['--area' => $this->areaId]);

        static::assertSame([['Dominique', 9.72]], $this->lines(['area' => $this->areaId]));
    }

    public function testAnUnknownAreaIsRefused(): void
    {
        $this->execute(['--area' => Uuid::v7()->toRfc4122()], 1);
        $this->execute(['--area' => 'lake'], 1);
    }

    /** @param array<string, string> $input */
    private function execute(array $input = [], int $expectedStatus = 0): string
    {
        $kernel = static::bootKernel();
        $tester = new CommandTester(new Application($kernel)->find('app:area-bests:compute'));

        static::assertSame($expectedStatus, $tester->execute($input));

        return $tester->getDisplay();
    }
}
