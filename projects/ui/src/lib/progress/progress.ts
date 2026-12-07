import { Directive } from '@angular/core';

/**
 * Progress bar on the native <progress>: it already has role="progressbar" and
 * announces the value to the screen reader; we only add the look.
 *
 *   <progress wxProgress [value]="42" max="100" aria-label="Progress of video.mp4"></progress>
 *
 * Without `value` the browser renders it as indeterminate.
 * Each engine renders the bar with its own pseudo-element, hence the three variants.
 */
@Directive({
  selector: 'progress[wxProgress]',
  host: {
    class:
      'block h-1.5 w-full appearance-none overflow-hidden rounded-full border-0 bg-surface-muted ' +
      '[&::-webkit-progress-bar]:bg-surface-muted ' +
      '[&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primary ' +
      '[&::-webkit-progress-value]:transition-[width] [&::-webkit-progress-value]:duration-300 ' +
      '[&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-primary',
  },
})
export class WxProgress {}
