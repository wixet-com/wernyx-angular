/**
 * Normalizes for comparison: lowercase and without accents, so "jose" finds "José".
 * NFD splits each letter from its accent ("é" → "e" + "´") and the regex removes the accents.
 */
export function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/**
 * Splits `text` into chunks, marking those that match `query`.
 * Returns data (not HTML) so the template renders them with <mark>:
 * this way we never use innerHTML and there is no risk of code injection.
 *
 *   splitMatches('José Pérez', 'pe') → [{text:'José ', match:false}, {text:'Pe', match:true}, {text:'rez', match:false}]
 */
export function splitMatches(text: string, query: string): { text: string; match: boolean }[] {
  const needle = normalize(query.trim());
  if (!needle) return [{ text, match: false }];

  // We normalize letter by letter so that the positions of the normalized text
  // match those of the original ("é" → "e" still takes 1 position) and
  // we can cut the original text at the same place.
  const haystack = [...text].map((char) => normalize(char)).join('');
  // Rare case (emojis, letters that normalize to 2 characters): better not to highlight than to highlight wrongly.
  if (haystack.length !== text.length) return [{ text, match: false }];

  const parts: { text: string; match: boolean }[] = [];
  let from = 0;
  let index = haystack.indexOf(needle);
  while (index !== -1) {
    if (index > from) parts.push({ text: text.slice(from, index), match: false });
    parts.push({ text: text.slice(index, index + needle.length), match: true });
    from = index + needle.length;
    index = haystack.indexOf(needle, from);
  }
  if (from < text.length) parts.push({ text: text.slice(from), match: false });
  return parts;
}
