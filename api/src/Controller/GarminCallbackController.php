<?php

declare(strict_types=1);

namespace App\Controller;

use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Where Garmin sends the browser back after the login (ADR 0028). It gives the code to the app, which finishes the login
 * with the token of the sailor: without this, a link of Garmin sent to someone else would connect their account to the
 * profile of the sender.
 */
final readonly class GarminCallbackController
{
    private const string APP_URL = 'sillage://garmin';

    #[Route('/garmin/callback', name: 'garmin_callback', methods: ['GET'])]
    public function __invoke(Request $request): RedirectResponse
    {
        // Without a code, the sailor has refused.
        $parameters = array_filter(
            ['code' => $request->query->all()['code'] ?? null, 'state' => $request->query->all()['state'] ?? null],
            \is_string(...),
        );
        if (2 !== \count($parameters)) {
            $parameters = ['error' => 'refused'];
        }

        return new RedirectResponse(self::APP_URL . '?' . http_build_query($parameters), headers: [
            'Cache-Control' => 'no-store',
        ]);
    }
}
