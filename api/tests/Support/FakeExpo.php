<?php

declare(strict_types=1);

namespace App\Tests\Support;

use Symfony\Component\HttpClient\Exception\TransportException;
use Symfony\Component\HttpClient\Response\MockResponse;

/** Stands for the push service of Expo (ADR 0033). Its state is static, as for FakeGarmin. */
final class FakeExpo
{
    public static bool $isAvailable = true;
    public static int $status = 200;

    /** @var list<array{to: string, title: string, body: string, channelId: string, data: array<string, string>}> */
    public static array $messages = [];

    /** @var array<string, string> the error of the ticket, by token */
    public static array $ticketErrors = [];

    /** @var array<string, string|null> the receipts that are ready, by ticket: the error, or null when it was delivered */
    public static array $receipts = [];

    public static function reset(): void
    {
        self::$isAvailable = true;
        self::$status = 200;
        self::$messages = [];
        self::$ticketErrors = [];
        self::$receipts = [];
    }

    /** @param array<string, mixed> $options */
    public static function answer(string $method, string $url, array $options): MockResponse
    {
        if (!self::$isAvailable) {
            throw new TransportException('Expo is down.');
        }

        /** @var string $body */
        $body = $options['body'];
        $answer = match ($method . ' ' . $url) {
            'POST https://exp.host/--/api/v2/push/send' => self::send($body),
            'POST https://exp.host/--/api/v2/push/getReceipts' => self::receipts($body),
            default => throw new \LogicException(\sprintf('Unexpected request: %s %s', $method, $url)),
        };

        return new MockResponse(json_encode(['data' => $answer], \JSON_THROW_ON_ERROR), [
            'http_code' => self::$status,
        ]);
    }

    /** @return list<array<string, mixed>> */
    private static function send(string $body): array
    {
        /** @var list<array{to: string, title: string, body: string, channelId: string, data: array<string, string>}> $messages */
        $messages = json_decode($body, associative: true, flags: \JSON_THROW_ON_ERROR);
        $tickets = [];
        foreach ($messages as $message) {
            self::$messages[] = $message;
            $error = self::$ticketErrors[$message['to']] ?? null;
            $tickets[] = null === $error
                ? ['status' => 'ok', 'id' => 'ticket-' . \count(self::$messages)]
                : self::error($error, $message['to']);
        }

        return $tickets;
    }

    /** @return array<string, array<string, mixed>> */
    private static function receipts(string $body): array
    {
        /** @var array{ids: list<string>} $request */
        $request = json_decode($body, associative: true, flags: \JSON_THROW_ON_ERROR);
        $receipts = [];
        foreach (array_intersect_key(self::$receipts, array_flip($request['ids'])) as $id => $error) {
            $receipts[$id] = null === $error ? ['status' => 'ok'] : self::error($error, 'ExponentPushToken[secret]');
        }

        return $receipts;
    }

    /** @return array<string, mixed> with the token in the message, as at Expo */
    private static function error(string $error, #[\SensitiveParameter] string $token): array
    {
        return [
            'status' => 'error',
            'message' => \sprintf('"%s" has a problem', $token),
            'details' => ['error' => $error],
        ];
    }
}
