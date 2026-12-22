<?php

declare(strict_types=1);

namespace App\Admin\Field;

use App\Admin\Form\CourseLinesType;
use EasyCorp\Bundle\EasyAdminBundle\Contracts\Field\FieldInterface;
use EasyCorp\Bundle\EasyAdminBundle\Field\FieldTrait;
use Symfony\Contracts\Translation\TranslatableInterface;

/**
 * The two lines of a course, drawn on a map or pasted as GeoJSON (ADR 0025). For the forms only.
 *
 * The CRUD controller must add the entry "admin-course-lines" to its assets: the forms of EasyAdmin 5.12 don't render the
 * AssetMapper entries of a field.
 */
final class CourseLinesField implements FieldInterface
{
    use FieldTrait;

    public static function new(string $propertyName, TranslatableInterface|string|bool|null $label = null): self
    {
        return new self()
            ->setProperty($propertyName)
            ->setLabel($label)
            ->setFormType(CourseLinesType::class)
            ->setDefaultColumns('col-12')
            ->addFormTheme('admin/field/map_editor.html.twig');
    }
}
