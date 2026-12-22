<?php

declare(strict_types=1);

namespace App\Controller\Admin;

use App\Entity\User;
use App\Repository\SpeedSessionRepository;
use EasyCorp\Bundle\EasyAdminBundle\Attribute\AdminRoute;
use EasyCorp\Bundle\EasyAdminBundle\Config\Action;
use EasyCorp\Bundle\EasyAdminBundle\Config\Actions;
use EasyCorp\Bundle\EasyAdminBundle\Config\Crud;
use EasyCorp\Bundle\EasyAdminBundle\Controller\AbstractCrudController;
use EasyCorp\Bundle\EasyAdminBundle\Field\DateField;
use EasyCorp\Bundle\EasyAdminBundle\Field\TextField;

use function Symfony\Component\String\u;
use function Symfony\Component\Translation\t;

/**
 * The profiles are created in the mobile app: the admin only changes and deletes them.
 *
 * @extends AbstractCrudController<User>
 */
#[AdminRoute(path: '/marins', name: 'sailor')]
final class SailorCrudController extends AbstractCrudController
{
    public function __construct(
        private readonly SpeedSessionRepository $sessions,
    ) {}

    #[\Override]
    public static function getEntityFqcn(): string
    {
        return User::class;
    }

    #[\Override]
    public function configureCrud(Crud $crud): Crud
    {
        return $crud
            ->setEntityLabelInSingular('admin.sailor.singular')
            ->setEntityLabelInPlural('admin.sailor.plural')
            ->setPageTitle(Crud::PAGE_EDIT, static fn(User $user): string => $user->nickname)
            ->setSearchFields(['nickname'])
            ->setDefaultSort(['nicknameCanonical' => 'ASC']);
    }

    #[\Override]
    public function configureActions(Actions $actions): Actions
    {
        return $actions->disable(Action::NEW, Action::DETAIL, Action::BATCH_DELETE)->update(
            Crud::PAGE_INDEX,
            Action::DELETE,
            fn(
                Action $action,
            ): Action => $action->askConfirmation(fn(User $user) => t('admin.sailor.delete_confirmation', [
                '%nickname%' => $user->nickname,
                '%count%' => $this->sessions->countOf($user),
            ])),
        );
    }

    #[\Override]
    public function configureFields(string $pageName): iterable
    {
        yield TextField::new('nickname', 'admin.sailor.nickname')->setFormTypeOptions([
            'empty_data' => '',
            'setter' => static function (User $user, string $nickname): void {
                // As in the DTOs of the API: u() gives the same bytes to the two Unicode forms of an accented letter.
                $user->rename(u($nickname)->trim()->toString());
            },
        ]);
        yield DateField::new('createdAt', 'admin.sailor.created_at')->hideOnForm();
        // A column needs a property. The value comes from the query.
        yield TextField::new('id', 'admin.sailor.sessions')
            ->hideOnForm()
            ->setSortable(false)
            ->formatValue(fn(mixed $value, User $user): int => $this->sessions->countOf($user));
    }
}
