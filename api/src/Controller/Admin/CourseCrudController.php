<?php

declare(strict_types=1);

namespace App\Controller\Admin;

use App\Admin\Field\CourseLinesField;
use App\Course\CourseWriter;
use App\Entity\Course;
use App\Entity\CourseDirection;
use Doctrine\ORM\EntityManagerInterface;
use EasyCorp\Bundle\EasyAdminBundle\Attribute\AdminRoute;
use EasyCorp\Bundle\EasyAdminBundle\Config\Action;
use EasyCorp\Bundle\EasyAdminBundle\Config\Actions;
use EasyCorp\Bundle\EasyAdminBundle\Config\Asset;
use EasyCorp\Bundle\EasyAdminBundle\Config\Assets;
use EasyCorp\Bundle\EasyAdminBundle\Config\Crud;
use EasyCorp\Bundle\EasyAdminBundle\Field\ChoiceField;
use EasyCorp\Bundle\EasyAdminBundle\Field\TextField;

use function Symfony\Component\String\u;
use function Symfony\Component\Translation\t;

/** @extends BatchDeletionCrudController<Course> */
#[AdminRoute(path: '/parcours', name: 'course')]
final class CourseCrudController extends BatchDeletionCrudController
{
    public function __construct(
        private readonly CourseWriter $writer,
    ) {}

    #[\Override]
    public static function getEntityFqcn(): string
    {
        return Course::class;
    }

    #[\Override]
    public function configureCrud(Crud $crud): Crud
    {
        return $crud
            ->setEntityLabelInSingular('admin.course.singular')
            ->setEntityLabelInPlural('admin.course.plural')
            ->setPageTitle(Crud::PAGE_NEW, 'admin.course.new')
            ->setPageTitle(Crud::PAGE_EDIT, static fn(Course $course): string => $course->name)
            ->setSearchFields(['name'])
            ->setDefaultSort(['name' => 'ASC'])
            ->askConfirmationOnBatchActions('admin.course.batch_delete_confirmation');
    }

    #[\Override]
    public function configureAssets(Assets $assets): Assets
    {
        return $assets->addAssetMapperEntry(Asset::new('admin-course-lines')->onlyOnForms());
    }

    #[\Override]
    public function configureActions(Actions $actions): Actions
    {
        return $actions
            ->disable(Action::DETAIL)
            ->update(Crud::PAGE_INDEX, Action::NEW, static fn(Action $action): Action => $action->setLabel(
                'admin.course.new',
            ))
            ->update(
                Crud::PAGE_INDEX,
                Action::DELETE,
                static fn(
                    Action $action,
                ): Action => $action->askConfirmation(static fn(
                    Course $course,
                ) => t('admin.course.delete_confirmation', ['%name%' => $course->name])),
            );
    }

    #[\Override]
    public function configureFields(string $pageName): iterable
    {
        yield TextField::new('name', 'admin.course.name')->setFormTypeOptions([
            'empty_data' => '',
            'setter' => static function (Course $course, string $name): void {
                $course->rename(u($name)->trim()->toString());
            },
        ]);
        yield ChoiceField::new('direction', 'admin.course.direction')
            ->setChoices([
                'admin.course.directions.one_way' => CourseDirection::OneWay,
                'admin.course.directions.any' => CourseDirection::Any,
                'admin.course.directions.round_trip' => CourseDirection::RoundTrip,
            ])
            ->setHelp('admin.course.direction_help')
            ->setFormTypeOptions([
                'setter' => static function (Course $course, CourseDirection $direction): void {
                    $course->changeDirection($direction);
                },
            ]);
        yield CourseLinesField::new('lines', 'admin.course.lines')->onlyOnForms();
    }

    /** An empty course, which the form fills before the validation. */
    #[\Override]
    public function createEntity(string $entityFqcn): Course
    {
        $empty = ['type' => 'LineString', 'coordinates' => []];

        return new Course('', $empty, $empty, CourseDirection::Any);
    }

    #[\Override]
    public function persistEntity(EntityManagerInterface $entityManager, object $entityInstance): void
    {
        $this->writer->save($entityInstance);
    }

    #[\Override]
    public function updateEntity(EntityManagerInterface $entityManager, object $entityInstance): void
    {
        $this->writer->save($entityInstance);
    }
}
