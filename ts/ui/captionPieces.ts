/** One on-screen piece of a narration passage. `text` keeps its trailing space, so the pieces join up to the passage. */
export interface CaptionPiece {
  readonly text: string;
  /** Share of the passage (0..1) at which this piece ends. */
  readonly endShare: number;
}

export interface CaptionSpace {
  readonly lines: number;
  readonly widthPx: number;
  /** Width of a string in the caption's font. */
  readonly measure: (text: string) => number;
}

const SENTENCE_END = /[.!?…]["”’)]*$/;
const CLAUSE_END = /[,;:—–]["”’)]*$/;
/** Costs that make the split prefer sentence ends, then commas and dashes, then any gap between words. */
const CLAUSE_BREAK_COST = 0.6;
const WORD_BREAK_COST = 2;
const HYPHEN_BREAK_COST = 5;
/** Text up to the next place where a browser may wrap: a space, a long dash, or a hyphen inside a word. */
const WRAP_UNITS = /(?:[^\s—-]|-(?![A-Za-z]))*(?:—|-(?=[A-Za-z]))?\s*/g;
/** Pieces shorter than this would only flash by. */
const MIN_PIECE_CHARS = 24;
const SHORT_PIECE_COST = 1.5;
/** The end of one sentence glued to part of the next is hard to read. */
const MIXED_SENTENCES_COST = 1.5;

function breakCost(text: string): number {
  if (SENTENCE_END.test(text)) return 0;
  if (text.endsWith('-')) return HYPHEN_BREAK_COST;
  return CLAUSE_END.test(text) ? CLAUSE_BREAK_COST : WORD_BREAK_COST;
}

/**
 * Splits a passage into pieces that each fit `space`: at sentence ends first, then at commas and dashes, then
 * between words. No word is lost or cut; a single word wider than the space gets a piece of its own.
 */
export function splitCaption(passage: string, space: CaptionSpace): CaptionPiece[] {
  const text = passage.trim();
  const words = (text.match(WRAP_UNITS) ?? []).filter((word) => word !== '');
  const n = words.length;
  if (n === 0) return [];

  // best[i]: cheapest way to split the words from `i` on.
  const best: { cost: number; next: number }[] = new Array(n + 1);
  best[n] = { cost: 0, next: n };
  for (let i = n - 1; i >= 0; i--) {
    const ends: { end: number; text: string }[] = [];
    let line = '';
    let lines = 1;
    let piece = '';
    for (let j = i; j < n; j++) {
      const word = words[j]!;
      if (line !== '' && space.measure((line + word).trimEnd()) > space.widthPx) {
        lines += 1;
        line = '';
      }
      if (lines > space.lines) break;
      line += word;
      piece += word;
      ends.push({ end: j + 1, text: piece.trimEnd() });
    }
    const startsSentence = i === 0 || SENTENCE_END.test(words[i - 1]!.trimEnd());
    const firstSentenceEnd = ends.findIndex((e) => SENTENCE_END.test(e.text));
    const fullest = ends[ends.length - 1]!.text.length;
    let choice = { cost: Infinity, next: i + 1 };
    for (const [k, e] of ends.entries()) {
      const mixed = firstSentenceEnd >= 0 && k > firstSentenceEnd && !(startsSentence && SENTENCE_END.test(e.text));
      const emptiness = 1 - e.text.length / fullest;
      const cost =
        1 +
        emptiness * emptiness +
        (e.end === n ? 0 : breakCost(e.text)) +
        (e.text.length < MIN_PIECE_CHARS ? SHORT_PIECE_COST : 0) +
        (mixed ? MIXED_SENTENCES_COST : 0) +
        best[e.end]!.cost;
      if (cost < choice.cost) choice = { cost, next: e.end };
    }
    best[i] = choice;
  }

  const pieces: CaptionPiece[] = [];
  let endChar = 0;
  for (let i = 0; i < n; i = best[i]!.next) {
    const piece = words.slice(i, best[i]!.next).join('');
    endChar += piece.length;
    pieces.push({ text: piece, endShare: endChar / text.length });
  }
  return pieces;
}

/** The piece to show once `progress` (0..1) of the passage has been spoken. */
export function captionPieceAt(pieces: readonly CaptionPiece[], progress: number): string {
  const piece = pieces.find((p) => progress < p.endShare) ?? pieces[pieces.length - 1];
  return piece?.text.trimEnd() ?? '';
}
