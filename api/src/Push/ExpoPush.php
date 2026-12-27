<?php

declare(strict_types=1);

namespace App\Push;

use App\Garmin\Payload;
use Symfony\Contracts\HttpClient\Exception\ExceptionInterface;
use Symfony\Contracts\HttpClient\HttpClientInterface;

/**
 * The push service of Expo (ADR 0033).
 *
 * @see https://docs.expo.dev/push-notifications/sending-notifications/
 */
final readonly class ExpoPush
{
    /** The limits of Expo for one request. */
    public const int MAX_MESSAGES = 100;
    public const int MAX_RECEIPTS = 1000;

    private const string URL = 'https://exp.host/--/api/v2/push/';
    /** The worker of the web server waits for the answer. */
    private const float TIMEOUT = 5;

    public function __construct(
        private HttpClientInterface $httpClient,
    ) {}

    /**
     * @param non-empty-list<array{to: string, title: string, body: string, channelId: string, data: array<string, string>}> $messages at most MAX_MESSAGES
     *
     * @return list<Delivery> one for each message, in the same order
     *
     * @throws ExpoUnavailableException
     */
    public function send(#[\SensitiveParameter] array $messages): array
    {
        $deliveries = [];
        foreach ($this->request('send', $messages)->objects('data') as $ticket) {
            $deliveries[] = Delivery::fromPayload($ticket);
        }

        return \count($deliveries) === \count($messages)
            ? $deliveries
            : throw new ExpoUnavailableException('Expo did not answer for each notification.');
    }

    /**
     * @param non-empty-list<string> $ticketIds at most MAX_RECEIPTS
     *
     * @return array<string, Delivery> by ticket, without those that Expo doesn't know: too recent, or older than a day
     *
     * @throws ExpoUnavailableException
     */
    public function receipts(array $ticketIds): array
    {
        $receipts = $this->request('getReceipts', ['ids' => $ticketIds])->object('data');
        $deliveries = [];
        foreach ($ticketIds as $ticketId) {
            $receipt = $receipts->object($ticketId);
            if (null !== $receipt->string('status')) {
                $deliveries[$ticketId] = Delivery::fromPayload($receipt);
            }
        }

        return $deliveries;
    }

    /**
     * @param array<array-key, mixed> $body
     *
     * @throws ExpoUnavailableException
     */
    private function request(string $path, #[\SensitiveParameter] array $body): Payload
    {
        try {
            $response = $this->httpClient->request('POST', self::URL . $path, [
                'json' => $body,
                'timeout' => self::TIMEOUT,
                'max_duration' => 2 * self::TIMEOUT,
            ]);
            $status = $response->getStatusCode();
            $content = $response->getContent(throw: false);
        } catch (ExceptionInterface $exception) {
            throw new ExpoUnavailableException('Expo does not answer.', previous: $exception);
        }

        if (200 !== $status) {
            throw new ExpoUnavailableException(\sprintf('Expo answered %d to %s.', $status, $path));
        }

        try {
            return Payload::fromJson($content);
        } catch (\JsonException $exception) {
            throw new ExpoUnavailableException('The answer of Expo is not JSON.', previous: $exception);
        }
    }
}
