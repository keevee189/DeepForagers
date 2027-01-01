import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { repoRoot } from './helpers/repo.js';

const REPO_ROOT = repoRoot();

const MAX_PICTURE_BYTES = 50 * 1024;
// bug-run --merge writes this wording on the collecting branch, and /check-daily turns it into PASS (night mark-fixes-pass) before the day branch.
const WAITS_FOR_CHECK_DAILY = 'waits for /check-daily';

function isAcceptedArchiveVerdict(area: string, result: string): boolean {
  if (!result || /AFTER FIXES|FAIL/i.test(result)) return false;
  if (/^PASS\b/i.test(result)) return true;
  return area === 'fixes/shipped' && result === WAITS_FOR_CHECK_DAILY;
}
// Walk evidence archived before bug pictures existed (2026-12-11); kept as it was.
const PRE_RULE_SHOTS = new Set(['ask-out-loud-ui-polish']);

/** The `shots/…` pictures a card really shows: code blocks and inline code are examples, not pictures. */
function shownPictures(designPath: string): Set<string> {
  if (!fs.existsSync(designPath)) return new Set();
  const text = fs.readFileSync(designPath, 'utf8').replace(/^[ \t]*```[\s\S]*?^[ \t]*```/gm, '').replace(/`[^`\n]*`/g, '');
  return new Set([...text.matchAll(/!\[[^\]]*\]\((shots\/[^)]+)\)/g)].map((m) => m[1]));
}

/** Checks every bug picture (`<card>/shots/`) under a fixes folder. Returns one line per problem, naming the file. */
function pictureProblems(fixesDir: string): { problems: string[]; pictures: number } {
  const problems: string[] = [];
  let pictures = 0;
  const entries = fs.readdirSync(fixesDir, { recursive: true, withFileTypes: true });
  for (const entry of entries) {
    if (entry.isFile() && entry.name === 'DESIGN.md') {
      for (const shown of shownPictures(path.join(entry.parentPath, entry.name))) {
        const file = path.join(entry.parentPath, shown);
        if (!fs.existsSync(file)) problems.push(`${path.relative(fixesDir, file)}: shown in its card but missing`);
      }
    }
    if (!entry.isDirectory() || entry.name !== 'shots') continue;
    const card = path.basename(entry.parentPath);
    if (PRE_RULE_SHOTS.has(card)) continue;
    const shown = shownPictures(path.join(entry.parentPath, 'DESIGN.md'));
    const shotsDir = path.join(entry.parentPath, entry.name);
    const names = fs.readdirSync(shotsDir).sort();
    if (names.length > 2) problems.push(`${path.relative(fixesDir, shotsDir)}: ${names.length} pictures (at most 2 per card)`);
    for (const name of names) {
      pictures++;
      const file = path.join(shotsDir, name);
      const label = path.relative(fixesDir, file);
      const bytes = fs.statSync(file).size;
      const suffix = name.startsWith(`${card}-`) ? name.slice(card.length + 1) : '';
      if (bytes > MAX_PICTURE_BYTES) problems.push(`${label}: ${Math.ceil(bytes / 1024)} KB (at most 50 KB)`);
      if (!/^(desktop|phone|landscape)\.(webp|jpe?g)$/.test(suffix)) problems.push(`${label}: name must be ${card}-<desktop|phone|landscape>.<webp|jpg>`);
      if (!shown.has(`shots/${name}`)) problems.push(`${label}: not shown in its card's DESIGN.md`);
    }
  }
  return { problems, pictures };
}

/** The words of a card's `Player impact:` line, in order. Meanings: the bug-run skill's `references/player-impact.md`. */
const IMPACT_WORDS = [
  ['blocked', 'looks wrong', 'no visible effect'],
  ['on opening', 'using a feature', 'unusual steps'],
  ['stays', 'clears itself'],
  ['everyone', 'some players'],
];

/** Checks the `Player impact:` line of every open fix and micro card. Tools have none. Returns one line per problem, naming the card. */
function impactProblems(fixesDir: string): { problems: string[]; cards: number } {
  const problems: string[] = [];
  let cards = 0;
  const micro = path.join(fixesDir, 'micro');
  for (const dir of [fixesDir, micro]) {
    if (!fs.existsSync(dir)) continue;
    for (const id of fs.readdirSync(dir).sort()) {
      const file = path.join(dir, id, 'DESIGN.md');
      if (!fs.existsSync(file)) continue;
      const text = fs.readFileSync(file, 'utf8');
      // Same rule as project-summary's isTooling(): a tool is a spec in plans/fixes/, never a micro card.
      if (dir !== micro && /^[ \t>*-]*\*{0,2}Track:\*{0,2}[ \t]*[`*]*(?:Process\s*\/\s*)?Tooling\b/im.test(text)) continue;
      cards += 1;
      // Case, spaces and backticks do not matter, as in the bug-list script.
      const value = text.match(/^\s*-\s*\*\*Player impact:\*\*[ \t]*(.*)$/m)?.[1]?.replace(/`/g, '').trim().toLowerCase();
      if (value === 'not a bug') continue;
      const parts = value?.split('·').map((p) => p.replace(/\s+/g, ' ').trim()) ?? [];
      const wrong = IMPACT_WORDS.findIndex((words, i) => !words.includes(parts[i] ?? ''));
      if (!value) problems.push(`${id}: no "Player impact:" line`);
      else if (wrong >= 0) problems.push(`${id}: Player impact "${parts[wrong] ?? ''}" must be one of: ${IMPACT_WORDS[wrong].join(', ')}`);
      else if (parts.length > 5 || (parts.length === 5 && (!/^with [\w.-]+$/.test(parts[4]) || parts[4] === `with ${id}`))) problems.push(`${id}: Player impact may only end with "with <another card id>"`);
    }
  }
  return { problems, cards };
}

const BUG_ID_RE = /^[CGOBXK]\.\d{12}$/;

/** Checks permanent Bug IDs on open bug cards and all standard findings lists (format and duplicates). */
function bugIdProblems(fixesDir: string): { problems: string[]; cards: number; rows: number } {
  const problems: string[] = [];
  let cards = 0;
  let rows = 0;
  const cardByBugId = new Map<string, string[]>();
  const rowByBugId = new Map<string, Array<{ label: string; answer: string }>>();
  const ANSWER = /→\s*((?:dropped|never|later)\b.*|[a-z0-9.]+(?:-[a-z0-9.]+)+\s*(?:[:(].*)?)$/;
  const plain = (s: string): string => s.replace(/[`]|\*\*/g, '').trim();

  const micro = path.join(fixesDir, 'micro');
  for (const dir of [fixesDir, micro]) {
    if (!fs.existsSync(dir)) continue;
    for (const id of fs.readdirSync(dir).sort()) {
      if (dir === fixesDir && ['shipped', 'abandoned', 'micro', 'ui-issues', 'findings'].includes(id)) continue;
      const file = path.join(dir, id, 'DESIGN.md');
      if (!fs.existsSync(file)) continue;
      const text = fs.readFileSync(file, 'utf8');
      if (dir !== micro && /^[ \t>*-]*\*{0,2}Track:\*{0,2}[ \t]*[`*]*(?:Process\s*\/\s*)?Tooling\b/im.test(text)) continue;
      cards += 1;
      const bugId = text.match(/^\s*-\s*\*\*Bug ID:\*\*[ \t]*(.*)$/m)?.[1]?.replace(/`/g, '').trim() ?? '';
      if (!bugId) {
        problems.push(`${id}: no "Bug ID:" line`);
      } else if (!BUG_ID_RE.test(bugId)) {
        problems.push(`${id}: invalid Bug ID "${bugId}" (expected [CGOBXK].<12 digits>)`);
      } else {
        const list = cardByBugId.get(bugId) ?? [];
        list.push(id);
        cardByBugId.set(bugId, list);
      }
    }
  }

  for (const [bugId, cardIds] of cardByBugId) {
    if (cardIds.length > 1) problems.push(`duplicate Bug ID ${bugId} on cards: ${cardIds.join(', ')}`);
  }

  // Open cards must not reuse the Bug ID of a shipped or abandoned card.
  for (const closedDir of ['shipped', 'abandoned', 'micro/shipped', 'micro/abandoned']) {
    const base = path.join(fixesDir, closedDir);
    if (!fs.existsSync(base)) continue;
    for (const id of fs.readdirSync(base).sort()) {
      const file = path.join(base, id, 'DESIGN.md');
      if (!fs.existsSync(file)) continue;
      const closedBugId = fs.readFileSync(file, 'utf8').match(/^\s*-\s*\*\*Bug ID:\*\*[ \t]*(.*)$/m)?.[1]?.replace(/`/g, '').trim() ?? '';
      if (closedBugId && cardByBugId.has(closedBugId)) {
        problems.push(`Bug ID ${closedBugId} on open card ${cardByBugId.get(closedBugId)!.join(', ')} duplicates closed card ${closedDir}/${id}`);
      }
    }
  }

  const findingsRoot = path.join(fixesDir, 'findings');
  if (fs.existsSync(findingsRoot)) {
    for (const dir of fs.readdirSync(findingsRoot).sort()) {
      const file = path.join(findingsRoot, dir, 'findings.md');
      if (!fs.existsSync(file)) continue;
      const text = fs.readFileSync(file, 'utf8');
      const lines = text.split('\n');
      const srcAnswers = new Map<string, string>();
      for (const m of text.matchAll(/^- \*\*((?:[CGOBXK]\.\d{12}|F\d+)):\*\*[ \t]*(.+)$/gm)) {
        const ans = plain(m[2]).match(ANSWER)?.[1] ?? '';
        srcAnswers.set(m[1], ans);
      }
      // Check picture links exist beside findings.md (ignoring fenced code blocks and inline code).
      const noCode = text.replace(/^[ \t]*```[\s\S]*?^[ \t]*```/gm, '').replace(/`[^`\n]*`/g, '');
      for (const pm of noCode.matchAll(/!\[[^\]]*\]\(([^)\s]+)\)/g)) {
        const rel = pm[1];
        if (/^https?:\/\//i.test(rel)) continue;
        if (!fs.existsSync(path.join(findingsRoot, dir, rel))) {
          problems.push(`${dir}: picture "${rel}" shown in findings.md is missing`);
        }
      }
      let inTable = false;
      for (const line of lines) {
        if (/^\s*(```|~~~)/.test(line)) { inTable = false; continue; }
        if (!line.trim().startsWith('|')) { inTable = false; continue; }
        const cells = line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => plain(c));
        if (!inTable) {
          if (cells[0] === '#' && cells.some((c) => /^Bug$/i.test(c))) inTable = true;
          continue;
        }
        if (cells.every((c) => /^:?-+:?$/.test(c))) continue;
        const rowId = cells[0];
        if (!rowId) {
          if (cells.some((c) => c.length > 0)) problems.push(`${dir}: finding row has an empty "#" cell`);
          continue;
        }
        const answer = srcAnswers.get(rowId) ?? '';
        const isOpenOrLater = !answer || /^later\b/i.test(answer);
        rows += 1;
        if (isOpenOrLater && !BUG_ID_RE.test(rowId)) {
          problems.push(`${dir} ${rowId}: open finding row must have a permanent Bug ID ([CGOBXK].<12 digits>)`);
        }
        if (BUG_ID_RE.test(rowId)) {
          if (!srcAnswers.has(rowId)) {
            problems.push(`${dir} ${rowId}: missing "- **${rowId}:**" source line`);
          }
          const list = rowByBugId.get(rowId) ?? [];
          list.push({ label: `${dir} ${rowId}`, answer });
          rowByBugId.set(rowId, list);
        }
      }
    }
  }

  for (const [bugId, entries] of rowByBugId) {
    if (entries.length > 1) problems.push(`duplicate Bug ID ${bugId} on finding rows: ${entries.map((e) => e.label).join(', ')}`);
    const cardIds = cardByBugId.get(bugId) ?? [];
    for (const entry of entries) {
      if (cardIds.length) {
        const target = entry.answer.match(/^[a-z0-9.]+(?:-[a-z0-9.]+)*/)?.[0] ?? '';
        if (!cardIds.includes(target)) {
          problems.push(`Bug ID ${bugId} shared by card ${cardIds.join(', ')} and finding row ${entry.label} (row must end with "→ <that card>")`);
        }
      }
    }
  }

  return { problems, cards, rows };
}

// Micro cards reviewed before 2026-12-22 say /check-fixes.
const REVIEW_ROW = /^\|\s*`\/check-(code|(?:micro-)?fixes)\b/;

describe('Process & technical standards stay in sync', () => {
  const standardsDir = path.join(REPO_ROOT, 'rules', 'standards');
  const standardFiles = fs
    .readdirSync(standardsDir)
    .filter((f) => f.endsWith('.md'))
    .sort();

  const agentsMd = fs.readFileSync(path.join(REPO_ROOT, 'AGENTS.md'), 'utf8');
  const templatePath = path.join(REPO_ROOT, 'plans', 'episodes', 'DESIGN_TEMPLATE.md');
  const templateMd = fs.readFileSync(templatePath, 'utf8');

  it('lists every active rules/standards/*.md file in AGENTS.md and DESIGN_TEMPLATE.md', () => {
    assert.ok(standardFiles.length > 0, 'expected at least one standard in rules/standards/');
    for (const file of standardFiles) {
      assert.ok(
        agentsMd.includes(`rules/standards/${file}`),
        `AGENTS.md is missing a reference to rules/standards/${file}`,
      );
      assert.ok(
        templateMd.includes(`rules/standards/${file}`),
        `plans/episodes/DESIGN_TEMPLATE.md is missing a §11 mirror for rules/standards/${file}`,
      );
    }
  });

  it('no longer asks for the removed `E` key', () => {
    const standard = fs.readFileSync(path.join(standardsDir, 'episode-platform-and-ux-spec.md'), 'utf8');
    assert.ok(!standard.includes('`E`') && !templateMd.includes('`E`'));
    assert.ok(standard.includes('testing shortcut, not a required control'));
  });

  it('resolves every rules/standards link in DESIGN_TEMPLATE.md and provides checkboxes', () => {
    const linked = [...templateMd.matchAll(/rules\/standards\/([a-z0-9-]+\.md)/g)].map((m) => m[1]);
    assert.ok(linked.length >= standardFiles.length, 'DESIGN_TEMPLATE.md should link all standards');
    for (const file of linked) {
      assert.ok(
        standardFiles.includes(file),
        `DESIGN_TEMPLATE.md links non-existent rules/standards/${file}`,
      );
    }

    const sections = templateMd.split(/^### 11\.\d+\s+/m).slice(1);
    assert.equal(
      sections.length,
      standardFiles.length,
      `expected one ### 11.<n> subsection per standard (${standardFiles.length}), found ${sections.length}`,
    );
    for (const sec of sections) {
      const heading = sec.split('\n', 1)[0];
      assert.match(
        sec,
        /^- \[[ x]\] /m,
        `DESIGN_TEMPLATE.md subsection "${heading}" must include at least one checklist item`,
      );
    }
  });

  it('keeps template-era episodes/*/DESIGN.md specs aligned with active standards and APIs', () => {
    const episodesDir = path.join(REPO_ROOT, 'plans', 'episodes');
    const slugs = fs
      .readdirSync(episodesDir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && d.name !== 'shipped' && d.name !== 'abandoned')
      .map((d) => d.name)
      .sort();

    for (const slug of slugs) {
      const designFile = path.join(episodesDir, slug, 'DESIGN.md');
      if (!fs.existsSync(designFile)) continue;
      const md = fs.readFileSync(designFile, 'utf8');

      // Dormant pre-template folders migrate when resumed; enforce on template-era specs only.
      const isTemplateEra = md.includes('## Status & Sign-Off Log') || md.includes('# Part A — Concept & Science');
      if (!isTemplateEra) continue;

      // Guard against retired pill-layout API options drifting back into active specs.
      assert.doesNotMatch(
        md,
        /\b(?:draw|layout)XrayOrganPills\([^)\n]*\brightMargin\b/,
        `${slug}/DESIGN.md still passes retired { rightMargin } to X-Ray pill helpers (use { exclusions })`,
      );

      // Once Part C §11 is populated (no longer marked _Pending (1c)_), every active standard must be covered.
      const partCPopulated = md.includes('## 11. Standards Compliance') && !/## 11\. Standards Compliance[\s\S]*?_Pending \(1c\)_/.test(md);
      if (partCPopulated) {
        for (const file of standardFiles) {
          assert.ok(
            md.includes(`rules/standards/${file}`),
            `${slug}/DESIGN.md §11 is missing active standard rules/standards/${file}`,
          );
        }
      }
    }
  });

  it('references the global review skills (/check-code, /check-ui) in AGENTS.md and both templates', () => {
    // The skills live outside the repo ($AGENT_HOME/agents/skills, shared by Claude and Antigravity),
    // so this test checks the process text, never the skill files themselves.
    for (const skillName of ['check-code', 'check-ui']) {
      assert.ok(agentsMd.includes(`/${skillName}`), `AGENTS.md must reference "/${skillName}"`);
      assert.ok(templateMd.includes(`/${skillName}`), `DESIGN_TEMPLATE.md must reference "/${skillName}"`);
    }
    // grill-this / audit-me were replaced by check-code / check-ui (2026-12-05); audit-feature is older still.
    for (const retired of ['grill-this', 'audit-me', 'audit-feature']) {
      assert.doesNotMatch(agentsMd, new RegExp(`\\b${retired}\\b`), `AGENTS.md still references retired "${retired}"`);
      assert.doesNotMatch(templateMd, new RegExp(`\\b${retired}\\b`), `DESIGN_TEMPLATE.md still references retired "${retired}"`);
    }
  });

  it('records a filled-in /check-code review row in every archived DESIGN.md (from 2026-12-03 on)', () => {
    // Folders archived before the review row existed are exempt by name; every new archive must carry the row.
    const legacy = new Set([
      'features/shipped/high-speed-replay-retrofit',
      'fixes/shipped/pill-clamp-hud-clearance',
      'features/shipped/unique_routes_to_experiences',
      'episodes/shipped/diver-b-emperor-penguin',
      'episodes/shipped/episode-06-orca-wave-wash-uplift',
      'episodes/shipped/episode-08-barreleye-fish',
      'episodes/shipped/episode-09-thresher-shark',
      'episodes/shipped/episode-11-blue-whale-gulp',
      'episodes/shipped/episode-12-marine-iguana',
      'episodes/shipped/episode-13-swordfish',
      'episodes/shipped/episode-14-cape-gannet',
      'episodes/shipped/episode-15-giant-cuttlefish',
      'episodes/shipped/episode-16-peacock-mantis-shrimp',
      'episodes/shipped/episode-17-reef-manta-ray',
      'episodes/shipped/episode-18-marbled-electric-ray',
      'episodes/shipped/episode-19-scalloped-hammerhead',
      'features/shipped/chapter-jumper',
      'features/shipped/landing-page',
      'features/shipped/expedition-mini-globe',
      'features/shipped/expedition-atlas-landing',
    ]);
    // Archived before the 2026-12-05 switch to /check-code; these keep their /grill-this row. Every later archive
    // needs a /check-code row whose verdict is a final PASS.
    const preSwitch = new Set([
      'features/shipped/atlas-mobile-world-view',
      'fixes/shipped/atlas-narrow-zoom-label-clearance',
      'features/shipped/atlas-pacific-coast-cluster',
      'features/shipped/episode-soundscape-richness',
      'features/shipped/hero-inspect-zoom',
      'fixes/shipped/ocean-reel-exit-fixes',
      'features/shipped/thresher-closeup-scale',
      'episodes/shipped/diver-a-leatherback-turtle',
      'episodes/shipped/episode-20-sailfish',
      'episodes/shipped/episode-21-giant-pacific-octopus',
      'episodes/shipped/episode-22-humboldt-squid',
      'features/shipped/screensaver-mode',
    ]);
    let checked = 0;
    for (const area of ['fixes/shipped', 'features/shipped', 'episodes/shipped']) {
      const dir = path.join(REPO_ROOT, 'plans', area);
      // A missing archive folder would silently skip every review-row check, so it fails instead.
      assert.ok(fs.existsSync(dir), `plans/${area}/ is missing (archived folders live there)`);
      for (const slug of fs.readdirSync(dir).sort()) {
        const designPath = path.join(dir, slug, 'DESIGN.md');
        if (!fs.existsSync(designPath) || legacy.has(`${area}/${slug}`)) continue;
        const lines = fs.readFileSync(designPath, 'utf8').split('\n');
        // Micro cards are reviewed in batches: a final-PASS /check-micro-fixes row stands in for /check-code.
        const codeRow = lines.find((line) => REVIEW_ROW.test(line));
        const key = `${area}/${slug}`;
        if (!codeRow && preSwitch.has(key)) {
          // Archived under the retired gate: its /grill-this row only needs a recorded result.
          const oldRow = lines.find((line) => /^\|\s*`\/grill-this\b/.test(line));
          assert.ok(oldRow, `plans/${key}/DESIGN.md has no /grill-this review row`);
          assert.ok((oldRow.split('|')[2]?.trim() ?? '').length > 0, `plans/${key}/DESIGN.md /grill-this row has no recorded result`);
          checked++;
          continue;
        }
        assert.ok(codeRow, `plans/${key}/DESIGN.md has no /check-code review row`);
        const result = codeRow.split('|')[2]?.replace(/\*/g, '').trim() ?? '';
        assert.ok(isAcceptedArchiveVerdict(area, result), `plans/${key}/DESIGN.md /check-code row does not record a valid verdict (${result})`);
        checked++;
      }
    }
    assert.ok(checked >= 2, `expected at least 2 reviewed archives, found ${checked}`);
  });

  it('accepts "waits for /check-daily" only for archived fixes', () => {
    assert.equal(isAcceptedArchiveVerdict('fixes/shipped', 'waits for /check-daily'), true);
    assert.equal(isAcceptedArchiveVerdict('features/shipped', 'waits for /check-daily'), false);
    assert.equal(isAcceptedArchiveVerdict('episodes/shipped', 'waits for /check-daily'), false);
    assert.equal(isAcceptedArchiveVerdict('fixes/shipped', 'waits for review'), false);
    assert.equal(isAcceptedArchiveVerdict('features/shipped', 'waits for review'), false);
    assert.equal(isAcceptedArchiveVerdict('episodes/shipped', 'waits for review'), false);
    assert.equal(isAcceptedArchiveVerdict('fixes/shipped', 'PASS'), true);
    assert.equal(isAcceptedArchiveVerdict('features/shipped', 'PASS'), true);
    assert.equal(isAcceptedArchiveVerdict('episodes/shipped', 'PASS'), true);
    assert.equal(isAcceptedArchiveVerdict('fixes/shipped', 'PASS AFTER FIXES'), false);
    assert.equal(isAcceptedArchiveVerdict('fixes/shipped', 'FAIL'), false);
    assert.equal(isAcceptedArchiveVerdict('fixes/shipped', ''), false);
  });

  it('accepts a micro review row under its old and its new name', () => {
    assert.match('| `/check-fixes b1` | PASS |', REVIEW_ROW);
    assert.match('| `/check-micro-fixes b1` | PASS |', REVIEW_ROW);
    assert.doesNotMatch('| `/check-ui b1` | PASS |', REVIEW_ROW);
  });

  it('verifies pinned Stage 1 exemplar DESIGN.md folders exist in plans/ and are listed in rules/skills/ideate.md', () => {
    const ideateRules = fs.readFileSync(path.join(REPO_ROOT, 'rules', 'skills', 'ideate.md'), 'utf8');
    for (const slug of ['episode-20-sailfish', 'episode-19-scalloped-hammerhead', 'episode-15-giant-cuttlefish']) {
      assert.ok(ideateRules.includes(slug), `rules/skills/ideate.md should reference pinned exemplar "${slug}"`);
      const inShipped = fs.existsSync(path.join(REPO_ROOT, 'plans', 'episodes', 'shipped', slug, 'DESIGN.md'));
      const inActive = fs.existsSync(path.join(REPO_ROOT, 'plans', 'episodes', slug, 'DESIGN.md'));
      assert.ok(
        inShipped || inActive,
        `pinned exemplar "${slug}/DESIGN.md" not found in plans/episodes/shipped or plans/episodes`,
      );
    }
  });

  it('keeps AGENTS.md slim below truncation limits, linked to all rules/skills/*.md addenda, and imported by CLAUDE.md', () => {
    const agentsBytes = Buffer.byteLength(agentsMd, 'utf8');
    assert.ok(
      agentsBytes <= 12_000,
      `AGENTS.md is ${agentsBytes} bytes (max 12,000 B so it stays well below rule-loader truncation limits)`,
    );
    const skillFiles = fs
      .readdirSync(path.join(REPO_ROOT, 'rules', 'skills'))
      .filter((f) => f.endsWith('.md'))
      .sort();
    assert.ok(skillFiles.length >= 4, `expected at least 4 rules/skills/*.md files, found ${skillFiles.length}`);
    for (const file of skillFiles) {
      assert.ok(agentsMd.includes(`rules/skills/${file}`), `AGENTS.md must reference rules/skills/${file}`);
    }
    const linkedSkills = [...agentsMd.matchAll(/rules\/skills\/([a-z0-9-]+\.md)/g)].map((m) => m[1]);
    assert.ok(linkedSkills.length >= skillFiles.length, 'AGENTS.md should link all rules/skills/*.md addenda');
    for (const file of linkedSkills) {
      assert.ok(
        skillFiles.includes(file),
        `AGENTS.md links non-existent rules/skills/${file}`,
      );
    }
    const claudePath = path.join(REPO_ROOT, 'CLAUDE.md');
    assert.ok(fs.existsSync(claudePath), 'CLAUDE.md must exist at repo root for Claude Code auto-loading');
    const claudeMd = fs.readFileSync(claudePath, 'utf8');
    assert.match(claudeMd, /^@AGENTS\.md$/m, 'CLAUDE.md must import @AGENTS.md');
  });

  it('keeps plans/fixes/FIX_TEMPLATE.md aligned with AGENTS.md and review skills', () => {
    const fixTemplatePath = path.join(REPO_ROOT, 'plans', 'fixes', 'FIX_TEMPLATE.md');
    assert.ok(fs.existsSync(fixTemplatePath), 'expected plans/fixes/FIX_TEMPLATE.md to exist');
    assert.ok(agentsMd.includes('plans/fixes/FIX_TEMPLATE.md'), 'AGENTS.md should link plans/fixes/FIX_TEMPLATE.md');
    const fixTemplateMd = fs.readFileSync(fixTemplatePath, 'utf8');
    assert.ok(fixTemplateMd.includes('Track A'), 'FIX_TEMPLATE.md should define Track A (UI / Routing / State)');
    assert.ok(fixTemplateMd.includes('Track B'), 'FIX_TEMPLATE.md should define Track B (Visual / Simulation / Retrofit)');
    assert.ok(fixTemplateMd.includes('### Track C — Process / Tooling'), 'FIX_TEMPLATE.md should define Track C (Process / Tooling)');
    assert.match(fixTemplateMd, /^- \*\*Track:\*\* .*`Process \/ Tooling`/m, 'FIX_TEMPLATE.md should offer the Process / Tooling track');
    assert.match(fixTemplateMd, /^\| Trial \(/m, 'FIX_TEMPLATE.md should have a Trial row for tools');
    for (const skillName of ['check-code', 'check-ui']) {
      assert.ok(fixTemplateMd.includes(`/${skillName}`), `FIX_TEMPLATE.md should include /${skillName} in verification`);
    }
    assert.doesNotMatch(fixTemplateMd, /\b(grill-this|audit-me)\b/, 'FIX_TEMPLATE.md still references a retired review skill');
  });

  it('keeps ## Essential tests in FIX_TEMPLATE.md and DESIGN_TEMPLATE.md', () => {
    const fixTemplateMd = fs.readFileSync(path.join(REPO_ROOT, 'plans', 'fixes', 'FIX_TEMPLATE.md'), 'utf8');
    assert.match(fixTemplateMd, /^## Essential tests$/m, 'FIX_TEMPLATE.md must have an "## Essential tests" section for features');
    assert.match(fixTemplateMd, /^## Must-run tests$/m, 'FIX_TEMPLATE.md must keep "## Must-run tests" for bugs');
    assert.match(fixTemplateMd, /^- \*\*Proof:\*\*/m, 'FIX_TEMPLATE.md must keep "Proof:" for bugs');
    assert.match(fixTemplateMd, /## Essential tests[\s\S]*?`unit`[\s\S]*?`browser`/, 'FIX_TEMPLATE.md Essential tests should note unit and browser tags');

    assert.match(templateMd, /^## Essential tests$/m, 'DESIGN_TEMPLATE.md must have an "## Essential tests" section for episodes');
    assert.match(templateMd, /## Essential tests[\s\S]*?special about this episode/i, 'DESIGN_TEMPLATE.md Essential tests should scope to what is special about the episode');
    assert.match(templateMd, /## Essential tests[\s\S]*?`unit`[\s\S]*?`browser`/, 'DESIGN_TEMPLATE.md Essential tests should note unit and browser tags');
  });

  it('keeps bug pictures on fix cards small, named after the card and shown in it', () => {
    const { problems, pictures } = pictureProblems(path.join(REPO_ROOT, 'plans', 'fixes'));
    assert.deepEqual(problems, []);
    assert.ok(pictures > 0, 'expected at least one bug picture under plans/fixes/**/shots/');
  });

  it('names the file of a bug picture that breaks a rule', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'card-pictures-'));
    try {
      const card = (id: string, design: string, shots: Record<string, number>): void => {
        fs.mkdirSync(path.join(dir, id, 'shots'), { recursive: true });
        fs.writeFileSync(path.join(dir, id, 'DESIGN.md'), design);
        for (const [name, bytes] of Object.entries(shots)) fs.writeFileSync(path.join(dir, id, 'shots', name), Buffer.alloc(bytes));
      };
      card('micro/good', '```markdown\n![x](shots/<id>-<screen>.webp)\n```\n![a](shots/good-phone.webp)\n![b](shots/good-desktop.jpg)', { 'good-phone.webp': 50 * 1024, 'good-desktop.jpg': 10 });
      assert.deepEqual(pictureProblems(dir), { problems: [], pictures: 2 });

      card('big', '![a](shots/big-phone.webp)', { 'big-phone.webp': 60 * 1024 });
      card('hidden', 'no picture here', { 'hidden-phone.webp': 10 });
      card('misnamed', '![a](shots/S1-phone.webp)', { 'S1-phone.webp': 10 });
      card('png', '![a](shots/png-phone.png)', { 'png-phone.png': 10 });
      card('gone', '![a](shots/gone-phone.webp)', {});
      card('indented', '- Seen:\n  ![a](shots/indented-phone.webp)', {});
      card('inline', 'Seen here: ![a](shots/inline-phone.webp)', {});
      card('example', 'See `![a](shots/example-phone.webp)`.\n\n  ```markdown\n  ![a](shots/example-phone.webp)\n  ```', { 'example-phone.webp': 10 });
      card('linked', '[a](shots/linked-phone.webp)', { 'linked-phone.webp': 10 });
      card('many', '![a](shots/many-phone.webp) ![b](shots/many-desktop.webp) ![c](shots/many-landscape.webp)', {
        'many-phone.webp': 1, 'many-desktop.webp': 1, 'many-landscape.webp': 1,
      });
      assert.deepEqual(pictureProblems(dir).problems.sort(), [
        'big/shots/big-phone.webp: 60 KB (at most 50 KB)',
        "example/shots/example-phone.webp: not shown in its card's DESIGN.md",
        'gone/shots/gone-phone.webp: shown in its card but missing',
        "hidden/shots/hidden-phone.webp: not shown in its card's DESIGN.md",
        'indented/shots/indented-phone.webp: shown in its card but missing',
        'inline/shots/inline-phone.webp: shown in its card but missing',
        "linked/shots/linked-phone.webp: not shown in its card's DESIGN.md",
        'many/shots: 3 pictures (at most 2 per card)',
        'misnamed/shots/S1-phone.webp: name must be misnamed-<desktop|phone|landscape>.<webp|jpg>',
        'png/shots/png-phone.png: name must be png-<desktop|phone|landscape>.<webp|jpg>',
      ]);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('has a valid Player impact line on every open bug card, and in both templates', () => {
    assert.deepEqual(impactProblems(path.join(REPO_ROOT, 'plans', 'fixes')).problems, []);
    for (const file of ['FIX_TEMPLATE.md', 'micro/README.md']) {
      const line = fs.readFileSync(path.join(REPO_ROOT, 'plans', 'fixes', file), 'utf8').match(/^- \*\*Player impact:\*\*.*$/m)?.[0] ?? '';
      for (const words of IMPACT_WORDS) assert.ok(line.includes(words.join(' | ')), `${file} should offer "${words.join(' | ')}"`);
    }
  });

  it('names the card and the word of a wrong Player impact line', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'impact-'));
    try {
      const card = (rel: string, line: string, track = 'A (UI / Routing / State)') => {
        fs.mkdirSync(path.join(dir, rel), { recursive: true });
        fs.writeFileSync(path.join(dir, rel, 'DESIGN.md'), `# x\n- **Track:** ${track}\n${line}\n`);
      };
      const good = '- **Player impact:** blocked · on opening · stays · everyone';
      card('good', good);
      card('micro/linked', `${good} · with good`);
      card('micro/tests', '- **Player impact:** not a bug');
      card('tool', '', '`Process / Tooling`');
      card('missing', '');
      card('micro/typo', good.replace('blocked', 'bloked'));
      card('micro/short', '- **Player impact:** blocked · on opening');
      card('micro/self', `${good} · with self`);
      card('shipped/old', '');
      // The same lines and tools as the bug-list script accepts.
      card('micro/loose', '  - **Player impact:** `Blocked`·on  opening · stays · everyone · With `good`');
      card('micro/caps', '- **Player impact:** Not a bug');
      card('micro/tool-card', '', 'Process / Tooling');
      card('tool-loose', '', '*process/tooling*');
      card('not-a-tool', '', 'ToolingFoo');
      assert.deepEqual(impactProblems(dir), { cards: 11, problems: [
        'missing: no "Player impact:" line',
        'not-a-tool: no "Player impact:" line',
        'self: Player impact may only end with "with <another card id>"',
        'short: Player impact "" must be one of: stays, clears itself',
        'tool-card: no "Player impact:" line',
        'typo: Player impact "bloked" must be one of: blocked, looks wrong, no visible effect',
      ] });
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('has a valid unique Bug ID on every open bug card and open finding row', () => {
    const res = bugIdProblems(path.join(REPO_ROOT, 'plans', 'fixes'));
    assert.deepEqual(res.problems, []);
    assert.ok(res.cards > 0, 'expected at least one open bug card');
  });

  it('catches missing, malformed, and duplicate Bug IDs', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bug-id-sync-'));
    try {
      const card = (rel: string, line: string, track = 'A (UI / Routing / State)'): void => {
        fs.mkdirSync(path.join(dir, rel), { recursive: true });
        fs.writeFileSync(path.join(dir, rel, 'DESIGN.md'), `# x\n- **Track:** ${track}\n${line}\n`);
      };
      card('card-a', '- **Bug ID:** G.261228201342');
      card('card-b', '- **Bug ID:** G.261228201342');
      card('card-missing', '');
      card('card-bad', '- **Bug ID:** 1342');
      card('card-match', '- **Bug ID:** C.261228100001');
      card('card-reuses-shipped', '- **Bug ID:** C.261228100099');
      card('shipped/old-shipped', '- **Bug ID:** C.261228100099');
      card('tool-card', '', '`Process / Tooling`');
      const fDir = path.join(dir, 'findings', '20261228-test');
      fs.mkdirSync(fDir, { recursive: true });
      fs.writeFileSync(path.join(fDir, 'findings.md'), [
        '# Findings: test',
        '',
        '| # | Bug | Where | What\'s wrong | How to see it | Likely cause |',
        '| :-- | :--- | :--- | :--- | :--- | :--- |',
        '| F1 | Open old | Home | Broken | Open | css |',
        '| F2 | Later old | Home | Broken | Open | css |',
        '| | Empty id | Home | Broken | Open | css |',
        '| C.261228100001 | Linked ok | Home | Broken | Open | css |',
        '| C.261228100001 | Dup row | Home | Broken | Open | css |',
        '| C.261228100002 | No source line | Home | Broken | Open | css |',
        '| G.261228201342 | Bad card share | Home | Broken | Open | css |',
        '',
        '- **F1:** test /check-ui S1, was there before',
        '- **F2:** test /check-ui S2, was there before → later',
        '- **C.261228100001:** test /check-ui S3, was there before → card-match',
        '- **G.261228201342:** test /check-ui S4, was there before → wrong-card',
        '',
        '![C.261228100001: dead](missing-pic.webp)',
        '',
      ].join('\n'));
      const res = bugIdProblems(dir);
      assert.deepEqual(res.problems.sort(), [
        '20261228-test C.261228100002: missing "- **C.261228100002:**" source line',
        '20261228-test F1: open finding row must have a permanent Bug ID ([CGOBXK].<12 digits>)',
        '20261228-test F2: open finding row must have a permanent Bug ID ([CGOBXK].<12 digits>)',
        '20261228-test: finding row has an empty "#" cell',
        '20261228-test: picture "missing-pic.webp" shown in findings.md is missing',
        'Bug ID C.261228100099 on open card card-reuses-shipped duplicates closed card shipped/old-shipped',
        'Bug ID G.261228201342 shared by card card-a, card-b and finding row 20261228-test G.261228201342 (row must end with "→ <that card>")',
        'card-bad: invalid Bug ID "1342" (expected [CGOBXK].<12 digits>)',
        'card-missing: no "Bug ID:" line',
        'duplicate Bug ID C.261228100001 on finding rows: 20261228-test C.261228100001, 20261228-test C.261228100001',
        'duplicate Bug ID G.261228201342 on cards: card-a, card-b',
      ]);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('enforces mandatory 2.5D in standards/template and requires every episode to satisfy is25dScene', async () => {
    const dimSpecMd = fs.readFileSync(path.join(standardsDir, 'dimensional-rendering-spec.md'), 'utf8');
    assert.doesNotMatch(dimSpecMd, /\(if 2\.5D\)/i, 'dimensional-rendering-spec.md must not qualify 2.5D items as optional');
    assert.doesNotMatch(templateMd, /\(if 2\.5D\)/i, 'DESIGN_TEMPLATE.md must not qualify 2.5D items as optional');

    const { EPISODE_CATALOG } = await import('../ts/episodes.js');
    const { is25dScene } = await import('../ts/renderer.js');
    const { createEpisodeTripState } = await import('../ts/simEngine.js');
    for (const ep of Object.values(EPISODE_CATALOG)) {
      const s = createEpisodeTripState(ep.id, 'seal', { viewportWidth: 1280 });
      assert.equal(
        is25dScene(s),
        true,
        `episode "${ep.id}" must satisfy is25dScene(s) === true`,
      );
    }
  });
});
