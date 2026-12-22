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
 * The GeoJSON text of the two lines of a course: a collection, with the start line first. The map writes in the same
 * text (assets/admin/course-lines.js).
 */
final class CourseLinesType extends AbstractType
{
    /** The names in the text. They aren't labels: a text with these names can be pasted in any order. */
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
                /** @var array{array{type: 'LineString', coordinates: list<array{float, float}>}, array{type: 'LineString', coordinates: list<array{float, float}>}} $lines */
                $course->moveLines($lines[0], $lines[1]);
            },
            'invalid_message' => 'The lines must be a GeoJSON collection of two lines.',
        ]);
    }

    #[\Override]
    public function getParent(): string
    {
        return TextareaType::class;
    }

    /** @param array{array{type: string, coordinates: list<array{float, float}>}, array{type: string, coordinates: list<array{float, float}>}}|null $lines */
    private static function toText(?array $lines): string
    {
        // A new course has no lines yet.
        if (null === $lines || [] === $lines[0]['coordinates']) {
            return '';
        }

        return json_encode(
            [
                'type' => 'FeatureCollection',
                'features' => [
                    ['type' => 'Feature', 'properties' => ['name' => self::START], 'geometry' => $lines[0]],
                    ['type' => 'Feature', 'properties' => ['name' => self::FINISH], 'geometry' => $lines[1]],
                ],
            ],
            \JSON_THROW_ON_ERROR | \JSON_UNESCAPED_UNICODE,
        );
    }

    /** @return list<array{type: 'LineString', coordinates: list<array{float, float}>}> */
    private static function toLines(?string $text): array
    {
        $features = GeoJsonLines::read($text ?? '');
        if (2 !== \count($features)) {
            throw new TransformationFailedException('The text is not a GeoJSON collection of two lines.');
        }

        if ([self::FINISH, self::START] === array_column($features, 'name')) {
            $features = array_reverse($features);
        }

        return array_column($features, 'line');
    }
}
