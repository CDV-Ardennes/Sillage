<?php

declare(strict_types=1);

namespace App\Admin\Form;

use App\Entity\Club;
use App\Entity\ClubLogo;
use Symfony\Component\Form\AbstractType;
use Symfony\Component\Form\Extension\Core\Type\CheckboxType;
use Symfony\Component\Form\Extension\Core\Type\FileType;
use Symfony\Component\Form\FormBuilderInterface;
use Symfony\Component\Form\FormInterface;
use Symfony\Component\Form\FormView;
use Symfony\Component\HttpFoundation\File\UploadedFile;
use Symfony\Component\OptionsResolver\OptionsResolver;
use Symfony\Component\Uid\Uuid;
use Symfony\Component\Validator\Constraints as Assert;

/** Shows the logo of a club, and replaces or removes it. */
final class ClubLogoType extends AbstractType
{
    private const string MAX_SIZE = '1M';
    private const string SIZE_MESSAGE = 'The logo must not be larger than 1 MB.';

    #[\Override]
    public function buildForm(FormBuilderInterface $builder, array $options): void
    {
        // The constraints are here and not on the entity, which never has the file.
        $builder->add('file', FileType::class, [
            'label' => 'admin.club.logo_file',
            'help' => 'admin.club.logo_help',
            'required' => false,
            'attr' => ['accept' => implode(',', ClubLogo::TYPES)],
            'constraints' => [
                new Assert\File(
                    maxSize: self::MAX_SIZE,
                    mimeTypes: ClubLogo::TYPES,
                    maxSizeMessage: self::SIZE_MESSAGE,
                    mimeTypesMessage: 'The logo must be a PNG, JPEG or WebP image.',
                    uploadIniSizeErrorMessage: self::SIZE_MESSAGE,
                ),
            ],
        ]);
        $builder->add('isRemoved', CheckboxType::class, ['label' => 'admin.club.logo_remove', 'required' => false]);
    }

    #[\Override]
    public function buildView(FormView $view, FormInterface $form, array $options): void
    {
        /** @var array{current: Uuid|null} $data */
        $data = $form->getData();
        $view->vars['logo_id'] = $data['current'];
    }

    #[\Override]
    public function configureOptions(OptionsResolver $resolver): void
    {
        $resolver->setDefaults([
            // Read before the submission: a logo that isn't saved yet has no address.
            'getter' => static fn(Club $club): array => ['current' => $club->logo?->id],
            'setter' => static function (Club $club, array $data): void {
                /** @var array{file: UploadedFile|null, isRemoved: bool} $data */
                $logo = self::read($data['file']);
                if (null !== $logo || $data['isRemoved']) {
                    $club->changeLogo($logo);
                }
            },
        ]);
    }

    /** The setter runs before the validation: a file that will be refused gives no logo. */
    private static function read(?UploadedFile $file): ?ClubLogo
    {
        $type = $file?->isValid() ? $file->getMimeType() : null;

        return null !== $file && null !== $type && \in_array($type, ClubLogo::TYPES, strict: true)
            ? new ClubLogo($file->getContent(), $type)
            : null;
    }
}
