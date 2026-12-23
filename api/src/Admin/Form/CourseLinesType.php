<?php

declare(strict_types=1);

namespace App\Admin\Form;

use App\Entity\Course;
use Symfony\Component\Form\AbstractType;
use Symfony\Component\Form\CallbackTransformer;
use Symfony\Component\Form\Exception\TransformationFailedException;
use Symfony\Component\Form\Extension\Core\Type\TextareaType;
use Symfony\Component\Form\FormBuilderInterface;
use Symfony\Component\OptionsResolver\OptionsResolver;

/**
 * The GeoJSON text of the lines of a course: a collection, from the start line to the finish line. The map writes in the
 * same text (assets/admin/course-lines.js).
 */
final class CourseLinesType extends AbstractType
{
    /** The names help to read the text. Only the order of the lines counts, so they are ignored when it is read. */
    private const string START = 'Départ';
    private const string FINISH = 'Arrivée';

    #[\Override]
    public function buildForm(FormBuilderInterface $builder, array $options): void
    {
        $builder->addModelTransformer(new CallbackTransformer(self::toText(...), self::toLines(...)));
    }

    #[\Override]
    public function configureOptions(OptionsResolver $resolver): void
    {
        $resolver->setDefaults([
            'setter' => static function (Course $course, array $lines): void {
                /** @var array{type: 'MultiLineString', coordinates: list<list<array{float, float}>>} $lines */
                $course->moveLines($lines);
            },
            'invalid_message' => 'The lines must be a GeoJSON collection of at least two lines.',
        ]);
    }

    #[\Override]
    public function getParent(): string
    {
        return TextareaType::class;
    }

    /** @param array{type: 'MultiLineString', coordinates: list<list<array{float, float}>>}|null $lines */
    private static function toText(?array $lines): string
    {
        // A new course has no lines yet.
        if (null === $lines || [] === $lines['coordinates']) {
            return '';
        }

        $last = \count($lines['coordinates']) - 1;

        return json_encode(
            [
                'type' => 'FeatureCollection',
                'features' => array_map(
                    static fn(int $position, array $points): array => [
                        'type' => 'Feature',
                        'properties' => ['name' => match ($position) {
                            0 => self::START,
                            $last => self::FINISH,
                            default => (string) $position,
                        }],
                        'geometry' => ['type' => 'LineString', 'coordinates' => $points],
                    ],
                    array_keys($lines['coordinates']),
                    $lines['coordinates'],
                ),
            ],
            \JSON_THROW_ON_ERROR | \JSON_UNESCAPED_UNICODE,
        );
    }

    /** @return array{type: 'MultiLineString', coordinates: list<list<array{float, float}>>} */
    private static function toLines(?string $text): array
    {
        $lines = GeoJsonLines::read($text ?? '');
        if (\count($lines) < 2) {
            throw new TransformationFailedException('The text is not a GeoJSON collection of at least two lines.');
        }

        return ['type' => 'MultiLineString', 'coordinates' => $lines];
    }
}
