<?php

declare(strict_types=1);

namespace App\Controller\Admin;

use EasyCorp\Bundle\EasyAdminBundle\Attribute\AdminDashboard;
use EasyCorp\Bundle\EasyAdminBundle\Config\Crud;
use EasyCorp\Bundle\EasyAdminBundle\Config\Dashboard;
use EasyCorp\Bundle\EasyAdminBundle\Config\MenuItem;
use EasyCorp\Bundle\EasyAdminBundle\Controller\AbstractDashboardController;
use Symfony\Component\HttpFoundation\Response;

/** The admin of the club (ADR 0024). It has no home page: it opens on the areas. */
#[AdminDashboard(routePath: '/admin', routeName: 'admin')]
final class DashboardController extends AbstractDashboardController
{
    #[\Override]
    public function index(): Response
    {
        return $this->redirectToRoute('admin_area_index');
    }

    #[\Override]
    public function configureDashboard(): Dashboard
    {
        return Dashboard::new()->setTitle('Sillage')->setFaviconPath('sillage-icon.png');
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
        yield MenuItem::linkTo(ClubCrudController::class, 'admin.club.plural', 'fa fa-sailboat');
        yield MenuItem::linkTo(SailorCrudController::class, 'admin.sailor.plural', 'fa fa-users');
        yield MenuItem::linkTo(AdminCrudController::class, 'admin.admin.plural', 'fa fa-key');
    }
}
