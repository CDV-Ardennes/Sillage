<?php

declare(strict_types=1);

namespace App\Controller\Admin;

use App\Admin\Field\OutlineField;
use App\Entity\RecordArea;
use App\Speed\RecordAreaWriter;
use Doctrine\ORM\EntityManagerInterface;
use EasyCorp\Bundle\EasyAdminBundle\Attribute\AdminRoute;
use EasyCorp\Bundle\EasyAdminBundle\Config\Action;
use EasyCorp\Bundle\EasyAdminBundle\Config\Actions;
use EasyCorp\Bundle\EasyAdminBundle\Config\Asset;
use EasyCorp\Bundle\EasyAdminBundle\Config\Assets;
use EasyCorp\Bundle\EasyAdminBundle\Config\Crud;
use EasyCorp\Bundle\EasyAdminBundle\Field\TextField;

use function Symfony\Component\String\u;
use function Symfony\Component\Translation\t;

/** @extends BatchDeletionCrudController<RecordArea> */
#[AdminRoute(path: '/zones', name: 'area')]
final class RecordAreaCrudController extends BatchDeletionCrudController
{
    public function __construct(
        private readonly RecordAreaWriter $writer,
    ) {}

    #[\Override]
    public static function getEntityFqcn(): string
    {
        return RecordArea::class;
    }

    #[\Override]
    public function configureCrud(Crud $crud): Crud
    {
        return $crud
            ->setEntityLabelInSingular('admin.area.singular')
            ->setEntityLabelInPlural('admin.area.plural')
            ->setPageTitle(Crud::PAGE_NEW, 'admin.area.new')
            ->setPageTitle(Crud::PAGE_EDIT, static fn(RecordArea $area): string => $area->name)
            ->setSearchFields(['name'])
            ->setDefaultSort(['name' => 'ASC'])
            ->askConfirmationOnBatchActions('admin.area.batch_delete_confirmation');
    }

    #[\Override]
    public function configureAssets(Assets $assets): Assets
    {
        return $assets->addAssetMapperEntry(Asset::new('admin-outline')->onlyOnForms());
    }

    #[\Override]
    public function configureActions(Actions $actions): Actions
    {
        return $actions
            ->disable(Action::DETAIL)
            ->update(Crud::PAGE_INDEX, Action::NEW, static fn(Action $action): Action => $action->setLabel(
                'admin.area.new',
            ))
            ->update(
                Crud::PAGE_INDEX,
                Action::DELETE,
                static fn(
                    Action $action,
                ): Action => $action->askConfirmation(static fn(
                    RecordArea $area,
                ) => t('admin.area.delete_confirmation', ['%name%' => $area->name])),
            );
    }

    #[\Override]
    public function configureFields(string $pageName): iterable
    {
        yield TextField::new('name', 'admin.area.name')->setFormTypeOptions([
            'empty_data' => '',
            'setter' => static function (RecordArea $area, string $name): void {
                $area->rename(u($name)->trim()->toString());
            },
        ]);
        yield OutlineField::new('polygon', 'admin.area.outline')->onlyOnForms();
    }

    /** An empty area, which the form fills before the validation. */
    #[\Override]
    public function createEntity(string $entityFqcn): RecordArea
    {
        return new RecordArea('', ['type' => 'Polygon', 'coordinates' => []]);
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
