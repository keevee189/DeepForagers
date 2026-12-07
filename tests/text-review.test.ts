/** Per-episode text review: planned-copy parsing and ✓ / NEW / MISSING marking (`plans/fixed/text-review-gates`). */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import type { TextStop } from './fixtures/runtime-text-collect.js';
import { buildTextReview, normalizeCopy, parsePlannedCopy } from './fixtures/text-review.js';

const DESIGN = `# Episode X
## 8. X-Ray Plan
- **Organ pills (3–5, ≤ 32 chars each):** "Swim bladder" → bladder; "Red muscle" → flank.

## 9. Callouts & Telemetry Plan
| Tier | Text (≤ 32 chars) | Chapter(s) | Anchor / placement | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 3 — Story-beat badge | Strike! | 3 | hero | |

## 10. On-Paper Narration Timing
| Ch | Narration text | Words |
| :--- | :--- | :--- |
| 1 | The hunt begins at dawn. | 5 |

## 10b. Copy Deck
| Where | Exact text | Claims used (C#) |
| :--- | :--- | :--- |
| spotlight ch1 #1 | “A school of sardines” | C1 |
| gemini notes | Sardines swim in schools of thousands. | C2 |
| gemini chip | Never shown on screen | C3 |
| Fact card Sardine | Silver scales flake off. | C4 |

## 11. Standards Compliance
| Tier | Text | x |
| :--- | :--- | :--- |
| 9 | Not planned copy | |
`;

const stop = (experience: string, name: string, lines: string[]): TextStop =>
  ({ experience, stop: name, lines: new Set(lines) }) as TextStop;

describe('Text review (plans/fixed/text-review-gates)', () => {
  it('reads §8 pills, §9 callouts, §10 narration and §10b Copy Deck, and nothing after', () => {
    const p = parsePlannedCopy(DESIGN);
    assert.deepEqual(
      p.copyDeck.map((r) => r.text),
      ['A school of sardines', 'Sardines swim in schools of thousands.', 'Never shown on screen', 'Silver scales flake off.']
    );
    assert.equal(p.copyDeck[3]!.where, 'Fact card Sardine');
    assert.deepEqual(p.other, ['Swim bladder', 'Red muscle', 'Strike!', 'The hunt begins at dawn.']);
  });

  it('normalizes quotes, dashes, case and trailing punctuation', () => {
    assert.equal(normalizeCopy('  “Deep”  Dive — now!  '), '"deep" dive - now');
  });

  it('marks planned lines ✓, unplanned lines NEW, and unshown Copy Deck rows MISSING', () => {
    const exp = 'episode:a';
    const stops = [
      stop(exp, 'ch1 Dawn', ['spotlight.title: A school of sardines', 'hud.zone: Polar Surface', 'shared: Same everywhere', 'hud.env: 10 m']),
      stop(exp, 'ch2 Hunt', ['popup: Strike!', 'gemini.desc: Sardines swim in schools of thousands.', 'shared: Same everywhere', 'hud.env: 30 m']),
      stop('episode:b', 'ch1 Other', ['shared: Same everywhere', 'hud.env: 5 m']),
    ];
    const r = buildTextReview(exp as TextStop['experience'], stops, parsePlannedCopy(DESIGN), ['episode:a | Polar | x'], 'DESIGN.md');
    assert.match(r.markdown, /- ✓ `spotlight.title` A school of sardines/);
    assert.match(r.markdown, /- ✓ `popup` Strike!/);
    assert.match(r.markdown, /- \*\*NEW\*\* `hud.zone` Polar Surface/);
    assert.match(r.markdown, /MISSING[^\n]*\n\n- `gemini chip` Never shown on screen/);
    assert.match(r.markdown, /- episode:a \| Polar \| x/);
    // Fact cards are not collected yet, so they are listed for check-ui, never as MISSING.
    assert.match(r.markdown, /Not checked here[^\n]*\n\n- `Fact card Sardine` Silver scales flake off\./);
    // Lines every experience shows go to the shared section, with this episode's numbers collapsed to a range.
    assert.match(r.markdown, /<details>[\s\S]*`hud.env` 10–30 m[\s\S]*`shared` Same everywhere/);
    assert.equal(r.missing, 1);
    const cold = buildTextReview(
      exp as TextStop['experience'],
      [stop(exp, 'ch1', ['hud.env: -1.9°C', 'popup: Ch 10-20']), stop(exp, 'ch2', ['hud.env: -1.8°C', 'popup: Ch 10-20'])],
      { copyDeck: [], other: [] },
      [],
      'DESIGN.md'
    );
    assert.match(cold.markdown, /`hud.env` -1.9–-1.8°C/);
    assert.match(cold.markdown, /`popup` Ch 10-20/);
    assert.equal(r.matched, 3);
    assert.equal(r.fresh, 1);
  });
});
