import { Directive, HostAttributeToken, inject } from '@angular/core';
import { WxField } from './field';

/**
 * Native <select> with the look of wxInput. For short, fixed lists (filters,
 * sorting): the native one is the most accessible and on mobile opens the system picker.
 * For search, templated options or many options → wx-select / wx-combobox.
 *
 *   <wx-field label="Status">
 *     <select wxNativeSelect>…</select>
 *   </wx-field>
 *
 * Like wxInput, it takes the id, aria-describedby and aria-invalid from wx-field. The
 * arrow is a mid-gray SVG, readable in both themes.
 */
@Directive({
  selector: 'select[wxNativeSelect]',
  host: {
    '[attr.id]': 'field?.controlId ?? ownId',
    '[attr.aria-describedby]': 'field?.describedBy()',
    '[attr.aria-invalid]': 'field?.isInvalid() || null',
    class:
      'h-10 w-full cursor-pointer appearance-none rounded-control border border-border-strong bg-surface-solid ' +
      "bg-[url('data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%23748594%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22m6%209%206%206%206-6%22%2F%3E%3C%2Fsvg%3E')] " +
      'bg-size-[1rem] bg-position-[right_0.75rem_center] bg-no-repeat pl-3.5 pr-9 text-sm text-fg ' +
      'outline-none transition-[border-color,box-shadow] duration-150 hover:border-fg-muted ' +
      'focus:border-primary focus:ring-3 focus:ring-primary/15 aria-invalid:border-danger ' +
      'disabled:cursor-not-allowed disabled:opacity-50',
  },
})
export class WxNativeSelect {
  protected readonly field = inject(WxField, { optional: true });
  protected readonly ownId = inject(new HostAttributeToken('id'), { optional: true });
}
