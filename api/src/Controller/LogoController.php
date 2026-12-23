<?php

declare(strict_types=1);

namespace App\Controller;

use App\Repository\ClubLogoRepository;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Routing\Requirement\Requirement;
use Symfony\Component\Uid\Uuid;

/**
 * The logo of a club (ADR 0029). It isn't personal data, so it needs no token and the caches can keep it. The address
 * changes with the logo.
 */
final readonly class LogoController
{
    private const int ONE_YEAR = 31_536_000;

    public function __construct(
        private ClubLogoRepository $logos,
    ) {}

    #[Route('/logos/{id}', name: 'logo', requirements: ['id' => Requirement::UUID], methods: ['GET'])]
    public function __invoke(Uuid $id): Response
    {
        $logo = $this->logos->find($id) ?? throw new NotFoundHttpException('Not Found');
        $response = new Response($logo->content(), headers: [
            'Content-Type' => $logo->type,
            'X-Content-Type-Options' => 'nosniff',
        ]);

        return $response->setCache(['public' => true, 'max_age' => self::ONE_YEAR, 'immutable' => true]);
    }
}
