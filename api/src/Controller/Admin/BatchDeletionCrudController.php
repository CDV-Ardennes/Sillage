<?php

declare(strict_types=1);

namespace App\Controller\Admin;

use Doctrine\ORM\EntityManagerInterface;
use EasyCorp\Bundle\EasyAdminBundle\Context\AdminContext;
use EasyCorp\Bundle\EasyAdminBundle\Controller\AbstractCrudController;
use EasyCorp\Bundle\EasyAdminBundle\Dto\BatchActionDto;
use Symfony\Component\HttpFoundation\Response;

use function Symfony\Component\Translation\t;

/**
 * A section where several items can be deleted at once. EasyAdmin deletes them one by one, and shows no message.
 *
 * @template TEntity of object
 *
 * @extends AbstractCrudController<TEntity>
 */
abstract class BatchDeletionCrudController extends AbstractCrudController
{
    private int $deletedCount = 0;

    #[\Override]
    public function batchDelete(AdminContext $context, BatchActionDto $batchActionDto): Response
    {
        // The worker of FrankenPHP keeps the controller between two requests.
        $this->deletedCount = 0;
        $response = parent::batchDelete($context, $batchActionDto);
        if ($this->deletedCount > 0) {
            $this->addFlash('success', t('admin.batch.deleted', ['%count%' => $this->deletedCount]));
        }

        return $response;
    }

    #[\Override]
    public function deleteEntity(EntityManagerInterface $entityManager, object $entityInstance): void
    {
        parent::deleteEntity($entityManager, $entityInstance);
        ++$this->deletedCount;
    }
}
