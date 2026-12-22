<?php

declare(strict_types=1);

namespace App\Garmin;

use App\Entity\User;
use Psr\Cache\CacheItemPoolInterface;

use function Symfony\Component\Clock\now;

/** The logins in progress, by their `state`. Each one works once, for 10 minutes. */
final readonly class LoginStates
{
    private const int LIFETIME = 600;

    public function __construct(
        private CacheItemPoolInterface $cache,
    ) {}

    /** @return array{string, Login} the state and its login */
    public function start(User $user): array
    {
        $state = self::random();
        $login = new Login($user->id, self::random(), now()->modify(\sprintf('+%d seconds', self::LIFETIME)));
        $item = $this->cache->getItem(self::key($state))->set($login)->expiresAfter(self::LIFETIME);
        if (!$this->cache->save($item)) {
            throw new \RuntimeException('The login at Garmin cannot be saved in the cache.');
        }

        return [$state, $login];
    }

    /** Null when the state is unknown, already used or too old, or belongs to another sailor. */
    public function take(string $state, User $user): ?Login
    {
        $key = self::key($state);
        /** @var Login|null $login */
        /** @var Login|null $login */
        $login = $this->cache->getItem($key)->get();
        $this->cache->deleteItem($key);

        return null !== $login && $login->userId->equals($user->id) && $login->expiresAt > now() ? $login : null;
    }

    /** 43 characters, the minimum of PKCE. */
    private static function random(): string
    {
        return sodium_bin2base64(random_bytes(32), \SODIUM_BASE64_VARIANT_URLSAFE_NO_PADDING);
    }

    private static function key(string $state): string
    {
        return 'garmin_login_' . hash('sha256', $state);
    }
}
