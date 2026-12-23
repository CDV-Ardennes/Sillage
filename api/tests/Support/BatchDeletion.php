<?php

declare(strict_types=1);

namespace App\Tests\Support;

use Symfony\Component\DomCrawler\Crawler;
use Symfony\Component\Uid\Uuid;

/** @require-extends AdminTestCase */
trait BatchDeletion
{
    /** Deletes several items of a list at once, as the JavaScript of EasyAdmin does. */
    protected function batchDelete(Crawler $list, Uuid ...$ids): void
    {
        $button = $list->filter('.batch-actions [data-action-batch]');
        $this->client->request('POST', (string) $button->attr('data-action-url'), [
            'batchActionName' => $button->attr('data-action-name'),
            'entityFqcn' => $button->attr('data-entity-fqcn'),
            'batchActionUrl' => $button->attr('data-action-url'),
            'batchActionCsrfToken' => $button->attr('data-action-csrf-token'),
            'batchActionEntityIds' => array_map(static fn(Uuid $id): string => $id->toRfc4122(), $ids),
        ]);
    }

    /** The JavaScript of EasyAdmin replaces %num_items% with the number of selected items. */
    protected static function assertBatchConfirmation(string $expected, Crawler $list): void
    {
        static::assertSame(
            $expected,
            $list->filter('.batch-actions [data-action-batch]')->attr('data-batch-action-confirm-message'),
        );
    }
}
