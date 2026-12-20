import type { SearchAliases, SearchEntry } from "./search.ts";

/** Every word must match. Rank by its strongest spelling; ties retain textbook order. */
export function searchTextbook(index: readonly SearchEntry[], query: string, limit = 40, aliases: SearchAliases = {}) {
  const words = query.toLowerCase().split(/\s+/).filter((word) => word.length >= 2);
  if (words.length === 0) return [];
  const spellings = words.map((word) => [word, ...(Object.prototype.hasOwnProperty.call(aliases, word) ? aliases[word] : [])]);
  const place = (entry: SearchEntry, spelling: string): number =>
    Math.max(
      entry.title.includes(spelling) ? (entry.section ? 3 : 8) : 0,
      entry.heading.includes(spelling) ? 6 : 0,
      entry.code.includes(spelling) ? 4 : 0,
      entry.body.includes(spelling) ? 1 : 0
    );
  const hits: { entry: SearchEntry; score: number }[] = [];
  for (const entry of index) {
    let score = 0;
    for (const options of spellings) {
      const best = Math.max(...options.map((spelling) => place(entry, spelling)));
      if (best === 0) {
        score = 0;
        break;
      }
      score += best;
    }
    if (score > 0) hits.push({ entry, score });
  }
  return hits.sort((left, right) => right.score - left.score).slice(0, limit);
}
