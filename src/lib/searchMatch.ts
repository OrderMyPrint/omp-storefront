import type { ConfigStep } from "@/data/catalogue";

/**
 * Reads a search like "matte lamination visiting cards" as a product plus its options, so search
 * can open that product with those options already chosen (docs/approvals/search-preselect-approval.md).
 * Only exact word matches against the catalogue's own names and option labels are used; when a
 * word fits more than one option equally well, nothing is guessed.
 */

const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "the",
  "with",
  "for",
  "of",
  "in",
  "on",
  "to",
  "my",
  "me",
  "i",
  "want",
  "need",
  "buy",
  "order",
  "custom",
  "print",
  "printing",
  "printed",
  "gsm",
  "pcs",
]);

/** Rough English stem, applied the same way to searches and labels: "laminated" ≈ "lamination". */
function stem(word: string): string {
  for (const suffix of ["ation", "ated", "ate", "ing", "ed", "es", "s", "y", "e"]) {
    if (suffix === "s" && word.endsWith("ss")) continue;
    if (word.endsWith(suffix) && word.length - suffix.length >= 3) return word.slice(0, -suffix.length);
  }
  return word;
}

/** Lower case, "1,000" → "1000", "2k" → "2000", "500pcs" → "500 pcs", "85×55" → "85 x 55". */
function normalise(text: string): string {
  return text
    .toLowerCase()
    .replace(/(\d),(?=\d{3}\b)/g, "$1")
    .replace(/\b(\d+)\s*k\b/g, (_, n: string) => String(Number(n) * 1000))
    .replace(/(\d)(pcs|pc|pieces|nos|qty)\b/g, "$1 $2")
    .replace(/×/g, " x ");
}

/** Plain words of a text, in order (numbers included). */
function tokens(text: string): string[] {
  return normalise(text)
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

/** Meaningful word stems of a text, in order, without stop words. */
export function searchWords(text: string): string[] {
  return tokens(text)
    .filter((word) => !STOP_WORDS.has(word))
    .map(stem);
}

/** Words that say "this number is how many": "500 pcs", "qty 500", "500 cards". */
const COUNT_WORDS = new Set([
  "pcs",
  "pc",
  "piece",
  "pieces",
  "nos",
  "qty",
  "quantity",
  "unit",
  "units",
  "copies",
  "sets",
]);
/** Words that say "this number is a size or weight", not a quantity: "350 gsm", "85 x 55". */
const MEASURE_WORDS = new Set(["gsm", "mm", "cm", "in", "inch", "inches", "ft", "feet", "x", "g", "gm", "m", "mtr"]);

type SearchableProduct = { name: string; steps: ConfigStep[]; unitNoun?: { one: string; many: string } };

function findQuantity(query: string, product: SearchableProduct): { value: number; word: string } | null {
  const words = tokens(query);
  const countStems = new Set([
    ...searchWords(product.name),
    ...(product.unitNoun ? searchWords(`${product.unitNoun.one} ${product.unitNoun.many}`) : []),
  ]);
  const labels = product.steps.flatMap((step) => step.choices.map((choice) => tokens(choice.label)));
  const optionNumbers = new Set(labels.flat().filter((w) => /^\d+$/.test(w)));
  /** "kraft 350": the word before the number belongs to the same option ("Kraft 350 GSM"). */
  const partOfOption = (word: string, before: string) =>
    labels.some((label) => label.includes(word) && label.some((w) => w !== word && stem(w) === stem(before)));
  for (const [index, word] of words.entries()) {
    if (!/^\d+$/.test(word)) continue;
    const value = Number(word);
    if (value < 1 || value > 1_000_000) continue;
    const before = words[index - 1] ?? "";
    const after = words[index + 1] ?? "";
    if (MEASURE_WORDS.has(after) || before === "x" || partOfOption(word, before)) continue;
    const counted = before === "qty" || before === "quantity" || COUNT_WORDS.has(after) || countStems.has(stem(after));
    // "350" is a paper weight in "Premium Matte 350 GSM" unless the search says it counts something.
    if (counted || !optionNumbers.has(word)) return { value, word };
  }
  return null;
}

/**
 * How many the search asks for: "500 matte lamination visiting cards" → 500, "qty 1,000" → 1000,
 * "2k stickers" → 2000. Sizes and weights ("350 gsm", "85 x 55") are not quantities, and a number
 * that is part of an option's name counts only when followed by "pcs", "cards" and the like.
 */
export function quantityFromSearch(query: string, product: SearchableProduct): number | undefined {
  return findQuantity(query, product)?.value;
}

/**
 * The product whose whole name is in the search ("dtf stickers" → DTF Stickers, not Stickers),
 * or `null` when none, or more than one equally long name, is.
 */
export function productNamedIn<T extends { name: string }>(query: string, products: T[]): T | null {
  const words = new Set(searchWords(query));
  const named = products
    .map((product) => ({ product, size: new Set(searchWords(product.name)).size }))
    .filter(({ product, size }) => size > 0 && searchWords(product.name).every((word) => words.has(word)));
  if (!named.length) return null;
  const longest = Math.max(...named.map((item) => item.size));
  const best = named.filter((item) => item.size === longest);
  return best.length === 1 ? best[0].product : null;
}

/**
 * Options named in the search, as `step id → choice id(s)`. A choice is picked only when it is the
 * single best match for the words it uses: "matte lamination" picks Finish › Matte lamination (both
 * words) over Paper › Premium Matte (one word); "matte" alone fits several options, so none is picked.
 */
export function selectionsFromSearch(query: string, product: SearchableProduct): Record<string, string | string[]> {
  const nameWords = new Set(searchWords(product.name));
  // The quantity's number is not an option ("300 visiting cards" is not Classic Matte 300 GSM).
  const quantityWord = findQuantity(query, product)?.word;
  const words = new Set(searchWords(query).filter((word) => !nameWords.has(word) && word !== quantityWord));
  if (!words.size) return {};

  const candidates = product.steps.flatMap((step) =>
    step.choices
      .filter((choice) => !choice.unavailable)
      .map((choice) => ({
        step,
        choice: choice.id,
        matched: [...new Set(searchWords(choice.label))].filter((word) => words.has(word)),
      }))
      .filter((candidate) => candidate.matched.length),
  );

  const used = new Set<string>();
  const picked = new Map<string, string[]>();
  for (;;) {
    const open = candidates
      .filter((candidate) => candidate.step.kind === "multi" || !picked.has(candidate.step.id))
      .filter((candidate) => !picked.get(candidate.step.id)?.includes(candidate.choice))
      .map((candidate) => ({ ...candidate, fresh: candidate.matched.filter((word) => !used.has(word)) }))
      .filter((candidate) => candidate.fresh.length);
    if (!open.length) break;
    const most = Math.max(...open.map((candidate) => candidate.fresh.length));
    const top = open.filter((candidate) => candidate.fresh.length === most);
    // Equal matches that compete — for the same word, or for one single-choice step — are
    // ambiguous: their words are spent without choosing anything.
    const clear = top.filter((candidate) =>
      top.every(
        (other) =>
          other === candidate ||
          (!other.fresh.some((word) => candidate.fresh.includes(word)) &&
            (candidate.step.kind === "multi" || other.step.id !== candidate.step.id)),
      ),
    );
    top.forEach((candidate) => candidate.fresh.forEach((word) => used.add(word)));
    clear.forEach((candidate) =>
      picked.set(candidate.step.id, [...(picked.get(candidate.step.id) ?? []), candidate.choice]),
    );
  }

  const selections: Record<string, string | string[]> = {};
  for (const step of product.steps) {
    const ids = picked.get(step.id);
    if (ids) selections[step.id] = step.kind === "multi" ? ids : ids[0];
  }
  return selections;
}

/** The URL key for a quantity; never a step id. */
export const QUANTITY_PARAM = "qty";

/** `?finish=matte&locations=front,back&qty=500` for a product link; empty when nothing was picked. */
export function selectionQuery(selections: Record<string, string | string[]>, quantity?: number): string {
  const params = new URLSearchParams();
  for (const [step, value] of Object.entries(selections))
    params.set(step, Array.isArray(value) ? value.join(",") : value);
  if (quantity) params.set(QUANTITY_PARAM, String(quantity));
  const query = params.toString();
  return query ? `?${query}` : "";
}

/** The product link for a search: its options and quantity, e.g. `?finish=matte&qty=500`. */
export function searchLinkQuery(query: string, product: SearchableProduct): string {
  return selectionQuery(selectionsFromSearch(query, product), quantityFromSearch(query, product));
}

/** A quantity from a product page's URL: a whole number from 1 to 1,000,000, else `undefined`. */
export function quantityFromParams(params: URLSearchParams): number | undefined {
  const raw = params.get(QUANTITY_PARAM);
  if (!raw || !/^\d{1,7}$/.test(raw)) return undefined;
  const value = Number(raw);
  return value >= 1 && value <= 1_000_000 ? value : undefined;
}

/**
 * Selections from a product page's URL, kept only where the step and choice exist and are available.
 * Values for multi steps are comma-separated.
 */
export function selectionsFromParams(params: URLSearchParams, steps: ConfigStep[]): Record<string, string | string[]> {
  const selections: Record<string, string | string[]> = {};
  for (const step of steps) {
    const raw = params.get(step.id);
    if (!raw) continue;
    const valid = raw.split(",").filter((id) => step.choices.some((choice) => choice.id === id && !choice.unavailable));
    if (!valid.length) continue;
    selections[step.id] = step.kind === "multi" ? [...new Set(valid)] : valid[0];
  }
  return selections;
}

/**
 * A size mix scaled to a new total, keeping its proportions: { S: 10, M: 25, L: 25, XL: 15, "2XL": 5 }
 * (80) becomes 100 as 12 / 31 / 31 / 19 / 7 (largest remainders get the leftover pieces). A mix with
 * nothing in it puts the whole total on the first size.
 */
export function spreadQuantity(sizes: Record<string, number>, total: number): Record<string, number> {
  const names = Object.keys(sizes);
  const current = names.reduce((sum, name) => sum + Math.max(0, sizes[name]), 0);
  if (!names.length) return sizes;
  if (!current) return Object.fromEntries(names.map((name, index) => [name, index === 0 ? total : 0]));
  const exact = names.map((name) => (Math.max(0, sizes[name]) * total) / current);
  const result = exact.map(Math.floor);
  let left = total - result.reduce((sum, value) => sum + value, 0);
  const order = exact
    .map((value, index) => ({ index, rest: value - Math.floor(value) }))
    .sort((a, b) => b.rest - a.rest);
  for (const { index } of order) {
    if (left <= 0) break;
    result[index] += 1;
    left -= 1;
  }
  return Object.fromEntries(names.map((name, index) => [name, result[index]]));
}
