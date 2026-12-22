<?php

declare(strict_types=1);

namespace App\Controller\Admin;

use App\Entity\Admin;
use App\Security\AdminVoter;
use EasyCorp\Bundle\EasyAdminBundle\Attribute\AdminRoute;
use EasyCorp\Bundle\EasyAdminBundle\Config\Action;
use EasyCorp\Bundle\EasyAdminBundle\Config\Actions;
use EasyCorp\Bundle\EasyAdminBundle\Config\Crud;
use EasyCorp\Bundle\EasyAdminBundle\Controller\AbstractCrudController;
use EasyCorp\Bundle\EasyAdminBundle\Field\DateField;
use EasyCorp\Bundle\EasyAdminBundle\Field\EmailField;

use function Symfony\Component\Translation\t;

/**
 * The emails that open the admin (ADR 0026). Another email is another person: it is added, not changed.
 *
 * @extends AbstractCrudController<Admin>
 */
#[AdminRoute(path: '/administrateurs', name: 'admin')]
final class AdminCrudController extends AbstractCrudController
{
    #[\Override]
    public static function getEntityFqcn(): string
    {
        return Admin::class;
    }

    #[\Override]
    public function configureCrud(Crud $crud): Crud
    {
        return $crud
            ->setEntityLabelInSingular('admin.admin.singular')
            ->setEntityLabelInPlural('admin.admin.plural')
            ->setPageTitle(Crud::PAGE_NEW, 'admin.admin.new')
            ->setSearchFields(['email'])
            ->setDefaultSort(['email' => 'ASC']);
    }

    #[\Override]
    public function configureActions(Actions $actions): Actions
    {
        return $actions
            ->disable(Action::EDIT, Action::DETAIL, Action::BATCH_DELETE)
            ->setPermission(Action::DELETE, AdminVoter::DELETE)
            ->update(Crud::PAGE_INDEX, Action::NEW, static fn(Action $action): Action => $action->setLabel(
                'admin.admin.new',
            ))
            ->update(
                Crud::PAGE_INDEX,
                Action::DELETE,
                static fn(
                    Action $action,
                ): Action => $action->askConfirmation(static fn(Admin $admin) => t('admin.admin.delete_confirmation', [
                    '%email%' => $admin->email,
                ])),
            );
    }

    #[\Override]
    public function configureFields(string $pageName): iterable
    {
        yield EmailField::new('email', 'admin.admin.email')->setHelp('admin.admin.email_help')->setFormTypeOptions([
            'empty_data' => '',
            'setter' => static function (Admin $admin, string $email): void {
                $admin->changeEmail($email);
            },
        ]);
        yield DateField::new('createdAt', 'admin.admin.created_at')->hideOnForm();
    }

    /** Without an email, which the form fills before the validation. */
    #[\Override]
    public function createEntity(string $entityFqcn): Admin
    {
        return new Admin('');
    }
}
