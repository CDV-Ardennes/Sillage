<?php

declare(strict_types=1);

namespace App\Contact;

use MeteoConcept\HCaptchaBundle\Exception\BadAnswerFromHCaptchaException;
use MeteoConcept\HCaptchaBundle\Form\HCaptchaResponse;
use MeteoConcept\HCaptchaBundle\Service\HCaptchaVerifier as BundleVerifier;
use Psr\Http\Client\ClientExceptionInterface;
use Symfony\Component\DependencyInjection\Attribute\AsDecorator;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpClient\Psr18Client;
use Symfony\Contracts\HttpClient\HttpClientInterface;

/**
 * The bundle turns a bad answer of hCaptcha into an error of the form, but not a failure of the network, which would be a
 * page of error without the text of the visitor.
 */
#[AsDecorator('meteo_concept_h_captcha.captcha_verifier')]
final class HCaptchaVerifier extends BundleVerifier
{
    private const float TIMEOUT = 5;

    public function __construct(HttpClientInterface $httpClient, #[\SensitiveParameter]
        #[Autowire(env: 'HCAPTCHA_SECRET')] string $secret)
    {
        $client = new Psr18Client($httpClient)->withOptions([
            'timeout' => self::TIMEOUT,
            'max_duration' => 2 * self::TIMEOUT,
        ]);
        parent::__construct($client, $client, $client, $secret);
    }

    #[\Override]
    public function verify(HCaptchaResponse $value, ?string &$output = null): bool
    {
        try {
            return parent::verify($value, $output);
        } catch (ClientExceptionInterface) {
            throw new BadAnswerFromHCaptchaException('hCaptcha does not answer.');
        }
    }
}
