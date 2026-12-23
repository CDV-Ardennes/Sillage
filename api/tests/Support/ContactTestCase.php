<?php

declare(strict_types=1);

namespace App\Tests\Support;

use Psr\Cache\CacheItemPoolInterface;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\DomCrawler\Crawler;

/** Sends the contact form (ADR 0030), with FakeHCaptcha. No email leaves the tests. */
abstract class ContactTestCase extends WebTestCase
{
    protected const array QUESTION = [
        'subject' => 'question',
        'name' => 'Camille Martin',
        'email' => 'camille@example.com',
        'message' => 'Quand arrive la version iPhone ?',
    ];
    protected const array CLUB = [
        'subject' => 'club',
        'name' => 'Camille Martin',
        'email' => 'camille@example.com',
        'clubName' => 'Voile du Lac',
        'clubTown' => 'Givet',
    ];
    protected const array WATER = [
        'subject' => 'zone',
        'name' => 'Camille Martin',
        'email' => 'camille@example.com',
        'waterName' => 'Grand Lac',
        'limits' => 'De la digue à la pointe nord',
    ];

    protected KernelBrowser $client;

    #[\Override]
    protected function setUp(): void
    {
        FakeHCaptcha::reset();
        $this->client = static::createClient();
        // One kernel for the whole test, so that a test can replace the mailer.
        $this->client->disableReboot();
        $limits = static::getContainer()->get('cache.rate_limiter');
        static::assertInstanceOf(CacheItemPoolInterface::class, $limits);
        $limits->clear();
    }

    /**
     * Sends the form as a browser does: the widget of hCaptcha adds its answer.
     *
     * @param array<string, string> $fields
     */
    protected function send(array $fields, ?string $answer = FakeHCaptcha::VALID_ANSWER): Crawler
    {
        $token = $this->client->request('GET', '/contact')->filter('input[name="contact[_token]"]')->attr('value');

        return $this->client->request(
            'POST',
            '/contact',
            [
                'contact' => [...$fields, '_token' => (string) $token],
                ...(null === $answer ? [] : ['h-captcha-response' => $answer]),
            ],
            server: ['HTTP_ORIGIN' => 'http://localhost'],
        );
    }
}
