<?php

declare(strict_types=1);

namespace App\Admin\Form;

use App\Entity\RecordArea;
use Symfony\Component\Form\AbstractType;
use Symfony\Component\Form\CallbackTransformer;
use Symfony\Component\Form\Exception\TransformationFailedException;
use Symfony\Component\Form\Extension\Core\Type\TextareaType;
use Symfony\Component\Form\FormBuilderInterface;
use Symfony\Component\OptionsResolver\OptionsResolver;

/** The GeoJSON text of an outline. The map writes in the same text (assets/admin/outline.js). */
final class OutlineType extends AbstractType
{
    #[\Override]
    public function buildForm(FormBuilderInterface $builder, array $options): void
    {
        $builder->addModelTransformer(new CallbackTransformer(self::toText(...), self::toPolygon(...)));
    }

    #[\Override]
    public function configureOptions(OptionsResolver $resolver): void
    {
        $resolver->setDefaults([
            'setter' => static function (RecordArea $area, array $polygon): void {
                /** @var array{type: 'Polygon', coordinates: list<list<array{float, float}>>} $polygon */
                $area->changeOutline($polygon);
            },
            'invalid_message' => 'The outline must be a GeoJSON polygon.',
        ]);
    }

    #[\Override]
    public function getParent(): string
    {
        return TextareaType::class;
    }

    /** @param array{type: string, coordinates: list<list<array{float, float}>>}|null $polygon */
    private static function toText(?array $polygon): string
    {
        // A new area has no outline yet.
        return null === $polygon || [] === $polygon['coordinates'] ? '' : json_encode($polygon, \JSON_THROW_ON_ERROR);
    }

    /** @return array{type: 'Polygon', coordinates: list<list<array{float, float}>>} */
    private static function toPolygon(?string $text): array
    {
        /** @var array<array-key, mixed>|bool|float|int|string|null $geometry */
        $geometry = json_decode($text ?? '', associative: true);
        if (
            !\is_array($geometry)
            || 'Polygon' !== ($geometry['type'] ?? null)
            || !self::isListOf($geometry['coordinates'] ?? null, self::isLine(...))
        ) {
            throw new TransformationFailedException('The text is not a GeoJSON polygon.');
        }

        /** @var list<list<array{float, float}>> $lines */
        $lines = $geometry['coordinates'];

        // Without the other members of the text, such as a coordinate system that the column doesn't accept.
        return ['type' => 'Polygon', 'coordinates' => $lines];
    }

    private static function isLine(mixed $line): bool
    {
        return self::isListOf($line, self::isPosition(...));
    }

    /** The column has two dimensions: an altitude can't be saved. */
    private static function isPosition(mixed $position): bool
    {
        return (
            self::isListOf($position, static fn(mixed $value): bool => \is_int($value) || \is_float($value))
            && \is_array($position)
            && 2 === \count($position)
        );
    }

    /** @param callable(mixed): bool $isValid */
    private static function isListOf(mixed $value, callable $isValid): bool
    {
        return \is_array($value) && array_is_list($value) && [] !== $value && array_all($value, $isValid);
    }
}
