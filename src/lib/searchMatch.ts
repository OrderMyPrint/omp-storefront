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

/** Meaningful word stems of a text, in order, without stop words. */
export function searchWords(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word && !STOP_WORDS.has(word))
    .map(stem);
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
export function selectionsFromSearch(
  query: string,
  product: { name: string; steps: ConfigStep[] },
): Record<string, string | string[]> {
  const nameWords = new Set(searchWords(product.name));
  const words = new Set(searchWords(query).filter((word) => !nameWords.has(word)));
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

/** `?finish=matte&location=front,back` for a product link; empty when nothing was picked. */
export function selectionQuery(selections: Record<string, string | string[]>): string {
  const params = new URLSearchParams();
  for (const [step, value] of Object.entries(selections))
    params.set(step, Array.isArray(value) ? value.join(",") : value);
  const query = params.toString();
  return query ? `?${query}` : "";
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
