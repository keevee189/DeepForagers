import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { repoRoot } from './helpers/repo.js';

const REPO_ROOT = repoRoot();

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
        // Micro cards are reviewed in batches: a final-PASS /check-fixes row stands in for /check-code.
        const codeRow = lines.find((line) => /^\|\s*`\/check-(code|fixes)\b/.test(line));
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
        assert.match(result, /^PASS\b/i, `plans/${key}/DESIGN.md /check-code row does not record a verdict (${result})`);
        assert.doesNotMatch(result, /AFTER FIXES|FAIL/i, `plans/${key}/DESIGN.md /check-code row is not a final PASS (${result})`);
        checked++;
      }
    }
    assert.ok(checked >= 2, `expected at least 2 reviewed archives, found ${checked}`);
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
