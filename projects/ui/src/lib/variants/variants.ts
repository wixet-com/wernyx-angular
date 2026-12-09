/*
 * Component options → Tailwind classes. Each component declares its classes once and picks them by
 * option (`appearance`, `size`, `tone`…), with types that only accept the declared values:
 *
 *   const badgeStyles = variants({
 *     base: 'inline-flex h-6 items-center',
 *     variants: { tone: { neutral: 'bg-surface-muted', danger: 'bg-danger-soft' } },
 *     defaultVariants: { tone: 'neutral' },
 *   });
 *   badgeStyles({ tone: 'danger' })   // 'inline-flex h-6 items-center bg-danger-soft'
 *
 * Classes are only concatenated, never merged: two options must not set the same CSS property (two
 * paddings, two backgrounds), because which one wins would depend on the generated stylesheet order.
 * A variant whose values are `true`/`false` takes a boolean; when it is not given and has no default,
 * its `false` classes apply.
 */

/** One class string or several (to split long lists and comment them). */
export type ClassValue = string | readonly string[];

type Options = Readonly<Record<string, unknown>>;

/** Value of an option: its declared keys, or a boolean when the keys are `true`/`false`. */
type OptionValue<Key> = Key extends 'true' | 'false' ? boolean : Key;

/** Options a style function accepts, from its `variants`. */
export type VariantProps<V> = {
  readonly [Name in keyof V]?: OptionValue<Extract<keyof V[Name], string>>;
};

/** Variant name and value key in effect, in declaration order. */
function selection(
  variants: Options,
  defaults: Options | undefined,
  props: Options | undefined,
): Map<string, string> {
  const selected = new Map<string, string>();
  for (const [name, values] of Object.entries(variants)) {
    let value = props?.[name] ?? defaults?.[name];
    if (value === undefined && typeof values === 'object' && values !== null && 'false' in values)
      value = false;
    if (typeof value === 'string' || typeof value === 'boolean') selected.set(name, String(value));
  }
  return selected;
}

function own(record: unknown, key: string): unknown {
  return typeof record === 'object' && record !== null && Object.hasOwn(record, key)
    ? Reflect.get(record, key)
    : undefined;
}

function push(classes: string[], value: unknown): void {
  if (typeof value === 'string') {
    if (value) classes.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) push(classes, item);
  }
}

function join(classes: readonly string[]): string {
  return classes.join(' ').split(/\s+/).filter(Boolean).join(' ');
}

/** Styles of an element: `base`, then each option's classes, then the matching combinations. */
export function variants<
  const V extends Readonly<Record<string, Readonly<Record<string, ClassValue>>>>,
>(config: {
  readonly base?: ClassValue;
  readonly variants: V;
  readonly defaultVariants?: VariantProps<V>;
  /** Extra classes when several options take these values at once. */
  readonly compoundVariants?: readonly (VariantProps<V> & { readonly class: ClassValue })[];
}): (props?: VariantProps<V>) => string {
  return (props) => {
    const selected = selection(config.variants, config.defaultVariants, props);
    const classes: string[] = [];
    push(classes, config.base);
    for (const [name, key] of selected) push(classes, own(own(config.variants, name), key));
    for (const compound of config.compoundVariants ?? []) {
      const matches = Object.entries(compound).every(
        ([name, value]) => name === 'class' || selected.get(name) === String(value),
      );
      if (matches) push(classes, compound.class);
    }
    return join(classes);
  };
}

/**
 * Styles of a component with several parts (`root`, `icon`…): each option gives classes per part.
 *
 *   const styles = buttonStyles({ size: 's' });
 *   styles.root()   styles.icon()
 */
export function slotVariants<
  const S extends Readonly<Record<string, ClassValue>>,
  const V extends Readonly<
    Record<string, Readonly<Record<string, Readonly<Partial<Record<keyof S, ClassValue>>>>>>
  >,
>(config: {
  readonly slots: S;
  readonly variants: V;
  readonly defaultVariants?: VariantProps<V>;
}): (props?: VariantProps<V>) => { readonly [Slot in keyof S]: () => string } {
  return (props) => {
    const selected = selection(config.variants, config.defaultVariants, props);
    const result: Record<string, () => string> = {};
    for (const [slot, base] of Object.entries(config.slots)) {
      const classes: string[] = [];
      push(classes, base);
      for (const [name, key] of selected)
        push(classes, own(own(own(config.variants, name), key), slot));
      const value = join(classes);
      result[slot] = () => value;
    }
    // Dynamic boundary: one entry per key of `slots`, built from the same object.
    return result as { readonly [Slot in keyof S]: () => string };
  };
}
