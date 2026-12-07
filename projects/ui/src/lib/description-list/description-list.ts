import { Directive } from '@angular/core';

/**
 * Label/value pairs (a resource's detail sheet): native <dl>, in two columns from
 * tablet up. Each pair goes in a <div>:
 *
 *   <dl wxDescriptionList>
 *     <div><dt>Size</dt><dd>12 MB</dd></div>
 *     <div><dt>Execution</dt><dd class="wx-mono">abc-123</dd></div>
 *   </dl>
 *
 * `wx-mono` for identifiers (monospaced and breaking wherever needed).
 */
@Directive({
  selector: 'dl[wxDescriptionList]',
  host: {
    class:
      'm-0 grid gap-x-6 sm:grid-cols-2 ' +
      '[&>div]:border-b [&>div]:border-border [&>div]:py-3 ' +
      '[&_dt]:text-xs [&_dt]:font-semibold [&_dt]:text-fg-muted ' +
      '[&_dd]:m-0 [&_dd]:mt-1 [&_dd]:text-sm [&_dd]:text-fg ' +
      '[&_dd.wx-mono]:break-all [&_dd.wx-mono]:font-mono [&_dd.wx-mono]:text-xs',
  },
})
export class WxDescriptionList {}
