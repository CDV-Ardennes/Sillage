<?php

declare(strict_types=1);

namespace App\Garmin;

/**
 * What Garmin knows of a connected sailor, as described in its public specification:
 * https://developerportal.garmin.com/sites/default/files/OAuth2PKCE.pdf
 */
final readonly class GarminUser
{
    private const string URL = 'https://apis.garmin.com/wellness-api/rest/user';

    /** The permission of the sailor that lets Garmin send their activities. */
    public const string ACTIVITY_PERMISSION = 'ACTIVITY_EXPORT';

    public function __construct(
        private GarminHttp $http,
    ) {}

    /** @throws GarminRefusedException|GarminUnavailableException */
    public function id(#[\SensitiveParameter] string $accessToken): string
    {
        return (
            $this->request('GET', '/id', $accessToken)->string('userId') ?? throw new GarminUnavailableException(
                'Garmin did not send the id of the user.',
            )
        );
    }

    /** @throws GarminRefusedException|GarminUnavailableException */
    public function sharesActivities(#[\SensitiveParameter] string $accessToken): bool
    {
        $answer = $this->request('GET', '/permissions', $accessToken);

        // The specification shows a list between braces, which isn't JSON: the list can be the answer, or be in it.
        return (
            $answer->contains(self::ACTIVITY_PERMISSION)
            || $answer->object('permissions')->contains(self::ACTIVITY_PERMISSION)
        );
    }

    /** @throws GarminRefusedException|GarminUnavailableException */
    public function deleteRegistration(#[\SensitiveParameter] string $accessToken): void
    {
        $this->request('DELETE', '/registration', $accessToken);
    }

    private function request(string $method, string $path, #[\SensitiveParameter] string $accessToken): Payload
    {
        return $this->http->request(
            $method,
            self::URL . $path,
            ['auth_bearer' => $accessToken],
            // The specification doesn't tell the status of a token that ended. TokenRenewer then tries a new one.
            static fn(int $status): bool => \in_array($status, [401, 403], strict: true),
        );
    }
}
