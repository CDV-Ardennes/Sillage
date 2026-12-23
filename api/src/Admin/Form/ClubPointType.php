<?php

declare(strict_types=1);

namespace App\Admin\Form;

use App\Entity\Club;
use Symfony\Component\Form\AbstractType;
use Symfony\Component\Form\CallbackTransformer;
use Symfony\Component\Form\Exception\TransformationFailedException;
use Symfony\Component\Form\Extension\Core\Type\TextareaType;
use Symfony\Component\Form\FormBuilderInterface;
use Symfony\Component\OptionsResolver\OptionsResolver;

/** The GeoJSON text of the point of a club. The map writes in the same text (assets/admin/club-point.js). */
final class ClubPointType extends AbstractType
{
    #[\Override]
    public function buildForm(FormBuilderInterface $builder, array $options): void
    {
        $builder->addModelTransformer(new CallbackTransformer(self::toText(...), self::toPoint(...)));
    }

    #[\Override]
    public function configureOptions(OptionsResolver $resolver): void
    {
        $resolver->setDefaults([
            'setter' => static function (Club $club, array $point): void {
                /** @var array{type: 'Point', coordinates: array{float, float}} $point */
                $club->move($point);
            },
            'invalid_message' => 'The location must be a GeoJSON point on the globe.',
        ]);
    }

    #[\Override]
    public function getParent(): string
    {
        return TextareaType::class;
    }

    /** @param array{type: string, coordinates: array{float, float}|array{}}|null $point */
    private static function toText(?array $point): string
    {
        // A new club has no point yet.
        return null === $point || [] === $point['coordinates'] ? '' : json_encode($point, \JSON_THROW_ON_ERROR);
    }

    /** @return array{type: 'Point', coordinates: array{float, float}} */
    private static function toPoint(?string $text): array
    {
        /** @var array<array-key, mixed>|bool|float|int|string|null $geometry */
        $geometry = json_decode($text ?? '', associative: true);
        if (
            !\is_array($geometry)
            || 'Point' !== ($geometry['type'] ?? null)
            || !GeoJson::isPosition($geometry['coordinates'] ?? null)
        ) {
            throw new TransformationFailedException('The text is not a GeoJSON point.');
        }

        /** @var array{float, float} $position */
        $position = $geometry['coordinates'];
        if (abs($position[0]) > 180 || abs($position[1]) > 90) {
            throw new TransformationFailedException('The point is not on the globe.');
        }

        return ['type' => 'Point', 'coordinates' => $position];
    }
}
