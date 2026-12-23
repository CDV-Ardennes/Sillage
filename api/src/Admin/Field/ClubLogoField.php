<?php

declare(strict_types=1);

namespace App\Admin\Field;

use App\Admin\Form\ClubLogoType;
use EasyCorp\Bundle\EasyAdminBundle\Contracts\Field\FieldInterface;
use EasyCorp\Bundle\EasyAdminBundle\Field\FieldTrait;
use Symfony\Contracts\Translation\TranslatableInterface;

/** The logo of a club, stored in the database (ADR 0029). For the forms only. */
final class ClubLogoField implements FieldInterface
{
    use FieldTrait;

    public static function new(string $propertyName, TranslatableInterface|string|bool|null $label = null): self
    {
        return new self()
            ->setProperty($propertyName)
            ->setLabel($label)
            ->setFormType(ClubLogoType::class)
            ->setDefaultColumns('col-12')
            ->addFormTheme('admin/field/club_logo.html.twig');
    }
}
