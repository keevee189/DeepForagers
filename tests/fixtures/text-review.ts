/**
 * Per-episode text review (`plans/fixed/text-review-gates`, Pass 2).
 *
 * Compares the text one experience really shows (from `runtime-text-collect.ts`, raw numbers kept) with the
 * copy planned in its `DESIGN.md` (§8 X-Ray pills, §9 callouts, §10 narration, §10b Copy Deck) and renders
 * `text-review.md`. Each on-screen line is marked:
 * - `✓`   it matches planned copy (or is part of a longer planned line);
 * - `NEW` it is on screen but planned nowhere: usually text from shared code, which needs a human read.
 * Each Copy Deck row that never reaches the screen is listed as `MISSING`. Only spotlight and Gemini rows can be
 * checked: Story Dock cards, target fact cards and canvas callouts are not collected yet, so those rows are
 * listed for `/check-ui` to read on screen instead.
 * Pure: no file or process access (the CLI is `tests/tools/text-review.ts`).
 */
import type { TextStop } from './runtime-text-collect.js';
import type { ExperienceId } from './text-guard.js';

/** Copy planned in a `DESIGN.md`. */
export interface PlannedCopy {
  /** §10b Copy Deck rows: where the line shows, and its exact text. */
  copyDeck: { where: string; text: string }[];
  /** Every other planned line (§8 pills, §9 callouts, §10 narration). */
  other: string[];
}

/** Lowercase, straight quotes, plain dashes, single spaces, no trailing punctuation. */
export function normalizeCopy(text: string): string {
  return text
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/[\s.!?…:;,]+$/u, '')
    .trim();
}

function tableRows(section: string): string[][] {
  const rows: string[][] = [];
  for (const raw of section.split('\n')) {
    const line = raw.trim();
    if (!line.startsWith('|') || /^\|\s*:?-{2,}/.test(line)) continue;
    rows.push(
      line
        .slice(1, line.endsWith('|') ? -1 : undefined)
        .split('|')
        .map((c) => c.trim())
    );
  }
  return rows;
}

/** Text of the `## <n>` section (up to the next `## ` or `# ` heading), or `''`. */
function section(md: string, heading: RegExp): string {
  const lines = md.split('\n');
  const start = lines.findIndex((l) => heading.test(l));
  if (start < 0) return '';
  const end = lines.findIndex((l, i) => i > start && /^#{1,2} /.test(l));
  return lines.slice(start + 1, end < 0 ? undefined : end).join('\n');
}

/** Column `name` of a section's first table (header row matched case-insensitively). */
function column(sectionText: string, name: RegExp): string[] {
  const rows = tableRows(sectionText);
  const header = rows[0];
  if (!header) return [];
  const idx = header.findIndex((h) => name.test(h));
  if (idx < 0) return [];
  return rows
    .slice(1)
    .map((r) => (r[idx] ?? '').replace(/^["“]|["”]$/g, '').trim())
    .filter((t) => t.length > 0);
}

/** Reads the planned copy out of a `DESIGN.md`. */
export function parsePlannedCopy(md: string): PlannedCopy {
  const deck = section(md, /^## 10b\b/);
  const deckRows = tableRows(deck);
  const header = deckRows[0] ?? [];
  const whereIdx = header.findIndex((h) => /where/i.test(h));
  const textIdx = header.findIndex((h) => /exact text|text/i.test(h));
  const copyDeck =
    textIdx < 0
      ? []
      : deckRows
          .slice(1)
          .map((r) => ({
            where: (r[whereIdx] ?? '').trim(),
            text: (r[textIdx] ?? '').replace(/^["“]|["”]$/g, '').trim(),
          }))
          .filter((r) => r.text.length > 0);

  const pills = section(md, /^## 8\b/);
  const pillQuotes = [...pills.matchAll(/["“`]([^"”`\n]{3,40})["”`]/g)].map((m) => m[1]!.trim());
  const other = [
    ...pillQuotes,
    ...column(section(md, /^## 9\b/), /^text/i),
    ...column(section(md, /^## 10\b/), /narration text/i),
  ];
  return { copyDeck, other };
}

/** Copy Deck `Where` values whose text the runtime collector sees. */
const COLLECTED_WHERE = /^\s*(spotlight|gemini)/i;

/** A number, with its minus sign unless it follows a word character (`10-20` stays two positives). */
const NUM = /(?<!\w)-?\d[\d,]*(\.\d+)?|\d[\d,]*(\.\d+)?/g;

/** Lines that differ only in their numbers become one template with each number shown as its range. */
function collapseNumbers(lines: readonly string[]): string[] {
  const groups = new Map<string, string[]>();
  for (const l of lines) {
    const key = l.replace(NUM, '#');
    groups.set(key, [...(groups.get(key) ?? []), l]);
  }
  const out: string[] = [];
  for (const [key, raws] of groups) {
    if (raws.length === 1) {
      out.push(raws[0]!);
      continue;
    }
    const cols = raws.map((r) => (r.match(NUM) ?? []).map((n) => Number(n.replace(/,/g, ''))));
    let i = 0;
    out.push(
      key.replace(/#/g, () => {
        const vals = cols.map((c) => c[i]!).filter((v) => Number.isFinite(v));
        i += 1;
        const lo = Math.min(...vals);
        const hi = Math.max(...vals);
        return lo === hi ? String(lo) : `${lo}–${hi}`;
      })
    );
  }
  return out.sort();
}

function sourceOf(line: string): string {
  return line.slice(0, line.indexOf(': '));
}

function textOf(line: string): string {
  return line.slice(line.indexOf(': ') + 2);
}

export interface TextReview {
  markdown: string;
  matched: number;
  fresh: number;
  missing: number;
}

/**
 * Renders the review for `experience`. `allStops` is every experience's stops, so lines that every
 * experience shows (shared code) are listed once at the end instead of in each chapter. `knownLeaks` are the
 * `KNOWN_LEAKS` entries for this experience.
 */
export function buildTextReview(
  experience: ExperienceId,
  allStops: readonly TextStop[],
  planned: PlannedCopy,
  knownLeaks: readonly string[],
  designPath: string
): TextReview {
  const stops = allStops.filter((s) => s.experience === experience);
  if (stops.length === 0) throw new Error(`no runtime text for ${experience}`);
  const mask = (l: string) => l.replace(NUM, '#');
  const otherSets = allStops
    .filter((s) => s.experience !== experience)
    .map((s) => new Set([...s.lines].map(mask)));
  const sharedMasked = new Set(
    [...stops[0]!.lines].map(mask).filter((m) => otherSets.every((set) => set.has(m)))
  );

  const plannedNorm = [...planned.copyDeck.map((r) => r.text), ...planned.other].map(normalizeCopy);
  const isPlanned = (text: string): boolean => {
    const t = normalizeCopy(text);
    return t.length > 0 && plannedNorm.some((p) => p === t || (t.length >= 8 && p.includes(t)));
  };

  let matched = 0;
  let fresh = 0;
  const seen = new Set<string>();
  const render = (lines: readonly string[]): string[] =>
    collapseNumbers(lines).map((l) => {
      const ok = isPlanned(textOf(l));
      if (!seen.has(l)) {
        seen.add(l);
        if (ok) matched += 1;
        else fresh += 1;
      }
      return `- ${ok ? '✓' : '**NEW**'} \`${sourceOf(l)}\` ${textOf(l)}`;
    });

  const own = (s: TextStop) => [...s.lines].filter((l) => !sharedMasked.has(mask(l)));
  const ownSets = stops.map((s) => new Set(own(s).map(mask)));
  const commonMasked = new Set(own(stops[0]!).map(mask).filter((m) => ownSets.every((set) => set.has(m))));

  const body: string[] = [];
  body.push('## All chapters', '', ...render(stops.flatMap((s) => own(s).filter((l) => commonMasked.has(mask(l))))), '');
  for (const s of stops) {
    body.push(`## ${s.stop}`, '', ...render(own(s).filter((l) => !commonMasked.has(mask(l)))), '');
  }

  const onScreen = stops.flatMap((s) => [...s.lines].map((l) => normalizeCopy(textOf(l))));
  const checkable = planned.copyDeck.filter((r) => COLLECTED_WHERE.test(r.where));
  const unchecked = planned.copyDeck.filter((r) => !COLLECTED_WHERE.test(r.where));
  const missingRows = checkable.filter((r) => {
    const want = normalizeCopy(r.text);
    return !onScreen.some((t) => t === want || t.includes(want));
  });

  const sharedLines = collapseNumbers(stops.flatMap((s) => [...s.lines].filter((l) => sharedMasked.has(mask(l)))));

  const out: string[] = [
    `# Text review: \`${experience}\``,
    '',
    `> Generated by \`npm run text-review\` from the running code and [DESIGN.md](${designPath}). Do not edit by hand:`,
    '> change §10b Copy Deck (and the code), then regenerate. Numbers are real; a range means the value changes while it shows.',
    '',
    '| ✓ planned | NEW (read these) | MISSING from screen |',
    '| :--- | :--- | :--- |',
    `| ${matched} | ${fresh} | ${missingRows.length} |`,
    '',
  ];
  if (planned.copyDeck.length === 0) {
    out.push('> No §10b Copy Deck found: only §8–§10 lines can match, so most lines show as NEW.', '');
  }
  if (knownLeaks.length > 0) {
    out.push('## Known wrong-animal / wrong-place lines (`KNOWN_LEAKS`)', '', ...knownLeaks.map((l) => `- ${l}`), '');
  }
  if (missingRows.length > 0) {
    out.push(
      '## MISSING: planned in §10b but never on screen',
      '',
      ...missingRows.map((r) => `- ${r.where ? `\`${r.where}\` ` : ''}${r.text}`),
      ''
    );
  }
  if (unchecked.length > 0) {
    out.push(
      '## Not checked here: read these on screen (`/check-ui`)',
      '',
      ...unchecked.map((r) => `- ${r.where ? `\`${r.where}\` ` : ''}${r.text}`),
      ''
    );
  }
  out.push(...body);
  out.push(
    '## Shared text (every experience shows it)',
    '',
    '<details><summary>Show the shared lines</summary>',
    '',
    ...sharedLines.map((l) => `- \`${sourceOf(l)}\` ${textOf(l)}`),
    '',
    '</details>',
    ''
  );
  return { markdown: out.join('\n'), matched, fresh, missing: missingRows.length };
}
