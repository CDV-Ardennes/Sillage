<?php

declare(strict_types=1);

namespace App\Garmin;

use Symfony\Contracts\HttpClient\Exception\ExceptionInterface;
use Symfony\Contracts\HttpClient\HttpClientInterface;

/** Sends a request to Garmin, and tells a refusal from a failure. */
final readonly class GarminHttp
{
    private const float TIMEOUT = 10;

    public function __construct(
        private HttpClientInterface $httpClient,
    ) {}

    /**
     * @param array<string, mixed>                             $options
     * @param \Closure(int $status, Payload $answer): bool $isRefusal
     *
     * @throws GarminRefusedException|GarminUnavailableException
     */
    public function request(
        string $method,
        string $url,
        #[\SensitiveParameter]
        array $options,
        \Closure $isRefusal,
    ): Payload {
        try {
            $response = $this->httpClient->request($method, $url, [
                ...$options,
                'timeout' => self::TIMEOUT,
                'max_duration' => 2 * self::TIMEOUT,
            ]);
            $status = $response->getStatusCode();
            $content = $response->getContent(throw: false);
        } catch (ExceptionInterface $exception) {
            throw new GarminUnavailableException('Garmin does not answer.', $exception);
        }

        $error = \sprintf('Garmin answered %d to %s %s.', $status, $method, $url);
        try {
            // The removal of a registration has no content, and an error can be an HTML page.
            $answer = Payload::fromJson('' === $content ? '{}' : $content);
        } catch (\JsonException $exception) {
            throw new GarminUnavailableException($error, $exception);
        }

        if ($isRefusal($status, $answer)) {
            throw new GarminRefusedException($error);
        }

        return $status >= 200 && $status < 300 ? $answer : throw new GarminUnavailableException($error);
    }
}
