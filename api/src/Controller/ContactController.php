<?php

declare(strict_types=1);

namespace App\Controller;

use App\Contact\ContactMailer;
use App\Contact\ContactMessage;
use App\Contact\ContactSubject;
use App\Contact\ContactType;
use App\Site\PublicPage;
use Symfony\Component\DependencyInjection\Attribute\Target;
use Symfony\Component\Form\FormFactoryInterface;
use Symfony\Component\Form\FormInterface;
use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\RateLimiter\RateLimiterFactoryInterface;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Routing\Generator\UrlGeneratorInterface;

/**
 * The contact form (ADR 0030). The query parameter "sujet" selects a subject, for the links of the landing page. When the
 * message can't be sent, the visitor keeps their text.
 */
final readonly class ContactController
{
    /** hCaptcha is the only other site of the public pages: https://docs.hcaptcha.com/#content-security-policy-settings */
    private const string CONTENT_SECURITY_POLICY = "default-src 'none'; script-src https://hcaptcha.com https://*.hcaptcha.com; frame-src https://hcaptcha.com https://*.hcaptcha.com; style-src 'self' https://hcaptcha.com https://*.hcaptcha.com; connect-src https://hcaptcha.com https://*.hcaptcha.com; font-src 'self'; img-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";

    public function __construct(
        private PublicPage $page,
        private ContactMailer $mailer,
        private FormFactoryInterface $formFactory,
        private UrlGeneratorInterface $urls,
        #[Target('contact')]
        private RateLimiterFactoryInterface $limiter,
    ) {}

    #[Route('/contact', name: 'contact', methods: ['GET', 'POST'])]
    public function form(Request $request): Response
    {
        $message = new ContactMessage();
        $message->subject = ContactSubject::tryFrom($request->query->getString('sujet'));

        // Each submission counts, valid or not, so that the calls to hCaptcha are limited too.
        if ($request->isMethod('POST')) {
            $limit = $this->limiter->create($request->getClientIp())->consume();
            if (!$limit->isAccepted()) {
                // Without validation, hCaptcha isn't called.
                $form = $this->formFactory->create(ContactType::class, $message, ['validation_groups' => false]);

                return $this->show($form->handleRequest($request), Response::HTTP_TOO_MANY_REQUESTS, 'rate_limited', [
                    'Retry-After' => (string) max(1, $limit->getRetryAfter()->getTimestamp() - time()),
                ]);
            }
        }

        $form = $this->formFactory->create(ContactType::class, $message)->handleRequest($request);
        if (!$form->isSubmitted()) {
            return $this->show($form);
        }
        if (!$form->isValid()) {
            return $this->show($form, Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        if (!$this->mailer->send($message)) {
            return $this->show($form, Response::HTTP_SERVICE_UNAVAILABLE, 'not_sent');
        }

        return new RedirectResponse($this->urls->generate('contact_confirmation'), Response::HTTP_SEE_OTHER);
    }

    #[Route('/contact/merci', name: 'contact_confirmation', methods: ['GET'])]
    public function confirmation(): Response
    {
        // Without a message sent, this page makes no sense: it isn't for the search engines.
        return $this->page->render('contact/confirmation.html.twig', headers: ['X-Robots-Tag' => 'noindex']);
    }

    /**
     * @param FormInterface                         $form
     * @param 'rate_limited'|'not_sent'|null $failure
     * @param array<string, string>          $headers
     */
    private function show(
        FormInterface $form,
        int $status = Response::HTTP_OK,
        ?string $failure = null,
        array $headers = [],
    ): Response {
        return $this->page->render(
            'contact/form.html.twig',
            [
                'form' => $form->createView(),
                'failure' => $failure,
            ],
            $status,
            [
                'Cache-Control' => 'private, no-store',
                'Content-Security-Policy' => self::CONTENT_SECURITY_POLICY,
                ...$headers,
            ],
        );
    }
}
