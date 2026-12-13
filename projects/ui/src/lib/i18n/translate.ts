import type { WX_EN } from './messages/ui.en';

/*
 * Dictionary types and utilities. `MessageKey` is the union of all its paths
 * ("ui.dialogs.confirm"…), so a misspelled key does not compile, neither in TS nor in
 * templates.
 */

type Widen<T> = { [K in keyof T]: T[K] extends string ? string : Widen<T[K]> };

/** The shape of a translation: same keys as the original, any text. */
export type Translation<T> = Widen<T>;

/**
 * Registry of the app dictionary. Without it only the library keys exist
 * (`ui.*`); the app extends it so its own keys are typed too:
 *
 *   declare module '@wernyx/ui' {
 *     interface WxRegister {
 *       messages: typeof APP_EN;
 *     }
 *   }
 */
export interface WxRegister {}

type RegisteredMessages = WxRegister extends { messages: infer M } ? M : typeof WX_EN;

export type Messages = Translation<RegisteredMessages>;

type Paths<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${Prefix}${K}` : Paths<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

/** All translation keys (the library's and, if registered, the app's). */
export type MessageKey = Paths<RegisteredMessages>;

export type MessageParams = Record<string, string | number>;

/**
 * Looks up the key and substitutes the parameters. If missing, returns the key (visible, does not break).
 *
 *   'Hello, {name}'                                         → { name: 'Ana' }
 *   '{count, plural, =0 {No rows} one {# row} other {# rows}}'       → { count: 3 }
 *
 * Plurals use ICU syntax (the same as @angular/localize or Transloco), only
 * with `plural`: `=n` for an exact number and the Intl.PluralRules categories of the
 * language (`one`, `other`…). `#` is the formatted number.
 */
export function translate(
  messages: Messages | Translation<typeof WX_EN>,
  key: MessageKey,
  params?: MessageParams,
  locale = 'en',
): string {
  let node: unknown = messages;
  for (const part of key.split('.')) node = (node as Record<string, unknown> | undefined)?.[part];
  if (typeof node !== 'string') return key;
  return params ? format(node, params, locale) : node;
}

function format(text: string, params: MessageParams, locale: string): string {
  let result = '';
  let index = 0;
  while (index < text.length) {
    const open = text.indexOf('{', index);
    if (open === -1) break;
    const close = matchingBrace(text, open);
    if (close === -1) break;
    result += text.slice(index, open) + placeholder(text.slice(open + 1, close), params, locale);
    index = close + 1;
  }
  return result + text.slice(index);
}

function placeholder(body: string, params: MessageParams, locale: string): string {
  const plural = /^\s*(\w+)\s*,\s*plural\s*,([\s\S]*)$/.exec(body);
  if (!plural) {
    const value = params[body.trim()];
    return value === undefined ? `{${body}}` : String(value);
  }
  const parameter = plural[1];
  const rest = plural[2];
  if (parameter === undefined || rest === undefined) return `{${body}}`;
  const count = Number(params[parameter]);
  if (Number.isNaN(count)) return `{${body}}`;

  const branches = new Map<string, string>();
  const selector = /\s*(=\d+|\w+)\s*\{/g;
  let match: RegExpExecArray | null;
  while ((match = selector.exec(rest))) {
    const open = match.index + match[0].length - 1;
    const close = matchingBrace(rest, open);
    if (close === -1) break;
    if (match[1] !== undefined) branches.set(match[1], rest.slice(open + 1, close));
    selector.lastIndex = close + 1;
  }
  const branch =
    branches.get(`=${count}`) ??
    branches.get(new Intl.PluralRules(locale).select(count)) ??
    branches.get('other') ??
    '';
  const number = new Intl.NumberFormat(locale).format(count);
  return format(branch.replaceAll('#', number), params, locale);
}

/** Position of the brace that closes the one opened at `open`, or -1. */
function matchingBrace(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === '{') depth++;
    else if (text[i] === '}' && --depth === 0) return i;
  }
  return -1;
}
