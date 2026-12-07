import { Component } from '@angular/core';
import { LocalOrdersTable, ServerOrdersTable } from './orders-table';

/** Both table modes together: the wx-data-table e2e tests run against this page. */
@Component({
  selector: 'story-data-table-playground',
  imports: [LocalOrdersTable, ServerOrdersTable],
  template: `
    <section class="grid gap-3">
      <h2 class="m-0 text-lg font-bold">Local orders</h2>
      <story-orders-local label="Local orders" />
    </section>
    <section class="mt-10 grid gap-3">
      <h2 class="m-0 text-lg font-bold">Server orders</h2>
      <story-orders-server label="Server orders" />
    </section>
  `,
})
export class DataTablePlayground {}
