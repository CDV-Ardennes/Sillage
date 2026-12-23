<?php

declare(strict_types=1);

namespace App\Controller\Admin;

use App\Admin\Field\ClubLogoField;
use App\Admin\Field\ClubPointField;
use App\Entity\Club;
use App\Repository\UserRepository;
use EasyCorp\Bundle\EasyAdminBundle\Attribute\AdminRoute;
use EasyCorp\Bundle\EasyAdminBundle\Config\Action;
use EasyCorp\Bundle\EasyAdminBundle\Config\Actions;
use EasyCorp\Bundle\EasyAdminBundle\Config\Asset;
use EasyCorp\Bundle\EasyAdminBundle\Config\Assets;
use EasyCorp\Bundle\EasyAdminBundle\Config\Crud;
use EasyCorp\Bundle\EasyAdminBundle\Field\TextField;

use function Symfony\Component\String\u;
use function Symfony\Component\Translation\t;

/**
 * The clubs that the sailors can join (ADR 0029).
 *
 * @extends BatchDeletionCrudController<Club>
 */
#[AdminRoute(path: '/clubs', name: 'club')]
final class ClubCrudController extends BatchDeletionCrudController
{
    public function __construct(
        private readonly UserRepository $users,
    ) {}

    #[\Override]
    public static function getEntityFqcn(): string
    {
        return Club::class;
    }

    #[\Override]
    public function configureCrud(Crud $crud): Crud
    {
        return $crud
            ->setEntityLabelInSingular('admin.club.singular')
            ->setEntityLabelInPlural('admin.club.plural')
            ->setPageTitle(Crud::PAGE_NEW, 'admin.club.new')
            ->setPageTitle(Crud::PAGE_EDIT, static fn(Club $club): string => $club->name)
            ->setSearchFields(['name', 'town'])
            ->setDefaultSort(['name' => 'ASC'])
            ->askConfirmationOnBatchActions('admin.club.batch_delete_confirmation');
    }

    #[\Override]
    public function configureAssets(Assets $assets): Assets
    {
        return $assets->addAssetMapperEntry(Asset::new('admin-club-point')->onlyOnForms());
    }

    #[\Override]
    public function configureActions(Actions $actions): Actions
    {
        return $actions
            ->disable(Action::DETAIL)
            ->update(Crud::PAGE_INDEX, Action::NEW, static fn(Action $action): Action => $action->setLabel(
                'admin.club.new',
            ))
            ->update(
                Crud::PAGE_INDEX,
                Action::DELETE,
                fn(
                    Action $action,
                ): Action => $action->askConfirmation(fn(Club $club) => t('admin.club.delete_confirmation', [
                    '%name%' => $club->name,
                    '%count%' => $this->users->countMembersOf($club),
                ])),
            );
    }

    #[\Override]
    public function configureFields(string $pageName): iterable
    {
        yield TextField::new('name', 'admin.club.name')->setFormTypeOptions([
            'empty_data' => '',
            'setter' => static function (Club $club, string $name): void {
                $club->rename(u($name)->trim()->toString());
            },
        ]);
        yield TextField::new('town', 'admin.club.town')->setFormTypeOptions([
            'empty_data' => '',
            'setter' => static function (Club $club, string $town): void {
                $club->changeTown(u($town)->trim()->toString());
            },
        ]);
        // A column needs a property. The value comes from the query.
        yield TextField::new('id', 'admin.club.members')
            ->hideOnForm()
            ->setSortable(false)
            ->formatValue(fn(mixed $value, Club $club): int => $this->users->countMembersOf($club));
        yield ClubPointField::new('location', 'admin.club.location')->onlyOnForms();
        yield ClubLogoField::new('logo', 'admin.club.logo')->onlyOnForms();
    }

    /** An empty club, which the form fills before the validation. */
    #[\Override]
    public function createEntity(string $entityFqcn): Club
    {
        return new Club('', '', ['type' => 'Point', 'coordinates' => []]);
    }
}
