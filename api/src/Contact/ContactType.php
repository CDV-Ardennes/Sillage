<?php

declare(strict_types=1);

namespace App\Contact;

use MeteoConcept\HCaptchaBundle\Form\HCaptchaType;
use Symfony\Component\Form\AbstractType;
use Symfony\Component\Form\Extension\Core\Type\EmailType;
use Symfony\Component\Form\Extension\Core\Type\EnumType;
use Symfony\Component\Form\Extension\Core\Type\TextareaType;
use Symfony\Component\Form\Extension\Core\Type\TextType;
use Symfony\Component\Form\FormBuilderInterface;
use Symfony\Component\Form\FormInterface;
use Symfony\Component\OptionsResolver\OptionsResolver;

/**
 * The contact form (ADR 0030). The style sheet hides the fields of the other subjects, so the browser can't require them:
 * only the server does.
 */
final class ContactType extends AbstractType
{
    #[\Override]
    public function buildForm(FormBuilderInterface $builder, array $options): void
    {
        $builder
            ->add('name', TextType::class, [
                'label' => 'contact.field.name',
                'attr' => ['autocomplete' => 'name'],
            ])
            ->add('email', EmailType::class, [
                'label' => 'contact.field.email',
                'help' => 'contact.field.email_help',
                'attr' => ['autocomplete' => 'email'],
            ])
            ->add('subject', EnumType::class, [
                'class' => ContactSubject::class,
                'label' => 'contact.field.subject',
                'choice_label' => static fn(ContactSubject $subject): string => $subject->labelKey(),
                'expanded' => true,
            ])
            ->add('organisation', TextType::class, [
                'label' => 'contact.field.organisation',
                'required' => false,
                'attr' => ['autocomplete' => 'organization'],
            ])
            ->add('clubName', TextType::class, [
                'label' => 'contact.field.club_name',
                'required' => false,
                'attr' => ['autocomplete' => 'organization'],
            ])
            ->add('clubTown', TextType::class, [
                'label' => 'contact.field.club_town',
                'required' => false,
                'attr' => ['autocomplete' => 'address-level2'],
            ])
            ->add('waterName', TextType::class, [
                'label' => 'contact.field.water_name',
                'help' => 'contact.field.water_name_help',
                'required' => false,
            ])
            ->add('limits', TextareaType::class, [
                'label' => 'contact.field.limits',
                'help' => 'contact.field.limits_help',
                'required' => false,
                'attr' => ['rows' => 5],
            ])
            ->add('message', TextareaType::class, [
                'label' => 'contact.field.message',
                'help' => 'contact.field.message_help',
                'required' => false,
                'attr' => ['rows' => 7],
            ])
            ->add('captcha', HCaptchaType::class, ['label' => 'contact.field.captcha']);
    }

    #[\Override]
    public function configureOptions(OptionsResolver $resolver): void
    {
        $resolver->setDefaults([
            'data_class' => ContactMessage::class,
            'validation_groups' => self::validationGroups(...),
        ]);
    }

    /**
     * @return list<string>
     */
    private static function validationGroups(FormInterface $form): array
    {
        /** @var ContactMessage|null $message */
        $message = $form->getData();

        return null !== $message?->subject ? ['Default', $message->subject->value] : ['Default'];
    }
}
