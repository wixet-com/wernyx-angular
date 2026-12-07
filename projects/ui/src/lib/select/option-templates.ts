import { Directive, TemplateRef, inject, input } from '@angular/core';
import type { WxSearchSource } from './search-source';

/** What a wxOption template receives. `$implicit` is what `let-user` gives. */
export interface WxOptionContext<T> {
  $implicit: T;
  /** Text the user has typed (for <wx-highlight>). */
  query: string;
  /** Whether it is the selected option. */
  selected: boolean;
}

/** What a wxSelected template receives. */
export interface WxSelectedContext<T> {
  $implicit: T;
}

/** Accepts the same as the component's `options`; only used to infer the type T. */
type TypeHint<T> = readonly T[] | WxSearchSource<T> | '' | undefined;

/**
 * Marks an <ng-template> as the way to render EACH OPTION of the dropdown.
 *
 *   <ng-template wxOption let-user let-query="query">
 *     <wx-avatar [name]="user.name" /> <wx-highlight [text]="user.name" [query]="query" />
 *   </ng-template>
 *
 * The component finds it with contentChild(WxOptionTemplate) and renders it with ngTemplateOutlet.
 *
 * Typing: Angular cannot know the type of the parent component's options.
 * If you write [wxOption]="users" (the same options), `let-user` becomes a User
 * instead of `any`, with autocompletion and type errors in the template.
 */
@Directive({ selector: 'ng-template[wxOption]' })
export class WxOptionTemplate<T> {
  readonly template = inject<TemplateRef<WxOptionContext<T>>>(TemplateRef);
  readonly wxOption = input<TypeHint<T>>();

  // "Type guard" for the template compiler: tells it the shape of the context.
  static ngTemplateContextGuard<T>(
    _dir: WxOptionTemplate<T>,
    ctx: unknown,
  ): ctx is WxOptionContext<T> {
    return true;
  }
}

/**
 * Marks an <ng-template> as the way to render THE SELECTION when the field does not have focus.
 *
 *   <ng-template [wxSelected]="users" let-user>
 *     <wx-avatar [name]="user.name" size="xs" /> {{ user.name }}
 *   </ng-template>
 */
@Directive({ selector: 'ng-template[wxSelected]' })
export class WxSelectedTemplate<T> {
  readonly template = inject<TemplateRef<WxSelectedContext<T>>>(TemplateRef);
  readonly wxSelected = input<TypeHint<T>>();

  static ngTemplateContextGuard<T>(
    _dir: WxSelectedTemplate<T>,
    ctx: unknown,
  ): ctx is WxSelectedContext<T> {
    return true;
  }
}
