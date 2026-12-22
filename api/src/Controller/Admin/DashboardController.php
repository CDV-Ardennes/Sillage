<?php

declare(strict_types=1);

namespace App\Controller\Admin;

use App\Repository\UserRepository;
use EasyCorp\Bundle\EasyAdminBundle\Attribute\AdminDashboard;
use EasyCorp\Bundle\EasyAdminBundle\Config\Crud;
use EasyCorp\Bundle\EasyAdminBundle\Config\Dashboard;
use EasyCorp\Bundle\EasyAdminBundle\Config\MenuItem;
use EasyCorp\Bundle\EasyAdminBundle\Config\UserMenu;
use EasyCorp\Bundle\EasyAdminBundle\Controller\AbstractDashboardController;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Security\Core\User\UserInterface;

/** The admin of the club (ADR 0024). It has no home page: it opens on the areas. */
#[AdminDashboard(routePath: '/admin', routeName: 'admin')]
final class DashboardController extends AbstractDashboardController
{
    public function __construct(
        private readonly UserRepository $users,
    ) {}

    #[\Override]
    public function index(): Response
    {
        return $this->redirectToRoute('admin_area_index');
    }

    #[\Override]
    public function configureDashboard(): Dashboard
    {
        return Dashboard::new()->setTitle('Sillage')->setFaviconPath('cdv-voile-ardennes.png');
    }

    #[\Override]
    public function configureCrud(): Crud
    {
        return Crud::new()->setTimezone('Europe/Paris')->showEntityActionsInlined();
    }

    #[\Override]
    public function configureMenuItems(): iterable
    {
        yield MenuItem::linkTo(RecordAreaCrudController::class, 'admin.area.plural', 'fa fa-draw-polygon');
        yield MenuItem::linkTo(CourseCrudController::class, 'admin.course.plural', 'fa fa-flag-checkered');
        yield MenuItem::linkTo(SailorCrudController::class, 'admin.sailor.plural', 'fa fa-users');
    }

    /** The identifier of the user is the "sub" of Coupée: the menu shows the nickname instead. */
    #[\Override]
    public function configureUserMenu(UserInterface $user): UserMenu
    {
        return parent::configureUserMenu($user)
            ->setName($this->users->findOneByCoupeeSubject($user->getUserIdentifier())?->nickname);
    }
}
