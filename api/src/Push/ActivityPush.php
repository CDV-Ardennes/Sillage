<?php

declare(strict_types=1);

namespace App\Push;

use App\Repository\PushDeviceRepository;
use Symfony\Component\Uid\Uuid;
use Symfony\Contracts\Translation\TranslatorInterface;

/** Tells the phones of the sailors that new activities of Garmin wait for them (ADR 0033). */
final readonly class ActivityPush
{
    /** The app creates this channel, and Android shows nothing without it: never change it. */
    private const string CHANNEL = 'garmin-activities';

    public function __construct(
        private PushDeviceRepository $devices,
        private ExpoPush $expo,
        private TranslatorInterface $translator,
        private DeliveryFollower $follower,
    ) {}

    /**
     * One notification for each phone. It says nothing of the activity, because it goes through Expo and Google.
     *
     * @param array<string, positive-int> $counts the number of new activities, by the id of the sailor
     *
     * @throws ExpoUnavailableException
     */
    public function send(array $counts): void
    {
        $messages = [];
        foreach ($counts as $userId => $count) {
            foreach ($this->devices->findTokensOf(Uuid::fromString($userId)) as $token) {
                $messages[] = [
                    'to' => $token,
                    'title' => $this->translator->trans('push.garmin.title', ['%count%' => $count]),
                    'body' => $this->translator->trans('push.garmin.body', ['%count%' => $count]),
                    'channelId' => self::CHANNEL,
                    'data' => ['type' => 'garmin'],
                ];
            }
        }

        foreach (array_chunk($messages, ExpoPush::MAX_MESSAGES) as $chunk) {
            foreach ($this->expo->send($chunk) as $index => $delivery) {
                $this->follower->follow($chunk[$index]['to'], $delivery);
            }
        }
    }
}
