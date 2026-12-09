import { describe, expect, it } from 'vitest';
import { slotVariants, variants } from './variants';

describe('variants', () => {
  const field = variants({
    base: ['flex', 'text-sm'],
    variants: {
      size: { s: 'h-8', m: 'h-10' },
      invalid: { true: 'border-danger', false: 'border-border' },
      disabled: { true: 'opacity-50' },
      appearance: { list: 'grid', segmented: 'inline-flex' },
    },
    defaultVariants: { size: 'm' },
    compoundVariants: [{ appearance: 'segmented', size: 's', class: 'px-2.5 py-1' }],
  });

  it('joins base, the chosen options and the defaults in declaration order', () => {
    expect(field()).toBe('flex text-sm h-10 border-border');
    expect(field({ size: 's', invalid: true, disabled: true })).toBe(
      'flex text-sm h-8 border-danger opacity-50',
    );
  });

  it('a boolean option without a default takes its false classes, and none if it has none', () => {
    expect(field({ invalid: false, disabled: false })).toBe('flex text-sm h-10 border-border');
  });

  it('adds a combination only when every value matches', () => {
    expect(field({ appearance: 'segmented', size: 's' })).toBe(
      'flex text-sm h-8 border-border inline-flex px-2.5 py-1',
    );
    expect(field({ appearance: 'segmented' })).toBe('flex text-sm h-10 border-border inline-flex');
  });

  it('only accepts the declared values', () => {
    // @ts-expect-error: `xl` is not a size
    expect(field({ size: 'xl' })).toBe('flex text-sm border-border');
    // @ts-expect-error: `invalid` is a boolean option
    void field({ invalid: 'yes' });
  });

  it('collapses whitespace and ignores empty classes', () => {
    expect(
      variants({ base: '  a   b ', variants: { size: { s: '', m: 'c' } } })({ size: 's' }),
    ).toBe('a b');
  });
});

describe('slotVariants', () => {
  const button = slotVariants({
    slots: { root: 'inline-flex', icon: 'shrink-0' },
    variants: {
      size: { s: { root: 'h-8', icon: 'size-3.5' }, m: { root: 'h-10', icon: 'size-4' } },
      tone: { danger: { root: 'bg-danger' } },
    },
    defaultVariants: { size: 'm' },
  });

  it('gives the classes of each part', () => {
    const styles = button({ size: 's', tone: 'danger' });
    expect(styles.root()).toBe('inline-flex h-8 bg-danger');
    expect(styles.icon()).toBe('shrink-0 size-3.5');
    expect(button().root()).toBe('inline-flex h-10');
  });

  it('only exposes the declared parts', () => {
    // @ts-expect-error: there is no `label` part
    expect(button().label).toBeUndefined();
  });
});
