import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

describe('Process & technical standards stay in sync', () => {
  const standardsDir = path.join(REPO_ROOT, 'rules', 'standards');
  const standardFiles = fs
    .readdirSync(standardsDir)
    .filter((f) => f.endsWith('.md'))
    .sort();

  const agentsMd = fs.readFileSync(path.join(REPO_ROOT, 'AGENTS.md'), 'utf8');
  const templatePath = path.join(REPO_ROOT, 'plans', 'FUTURE_EPISODES', 'DESIGN_TEMPLATE.md');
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
        `plans/FUTURE_EPISODES/DESIGN_TEMPLATE.md is missing a §11 mirror for rules/standards/${file}`,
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

  it('keeps template-era FUTURE_EPISODES/*/DESIGN.md specs aligned with active standards and APIs', () => {
    const futureDir = path.join(REPO_ROOT, 'plans', 'FUTURE_EPISODES');
    const slugs = fs
      .readdirSync(futureDir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort();

    for (const slug of slugs) {
      const designFile = path.join(futureDir, slug, 'DESIGN.md');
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
    // The skills live outside the repo (/home/antigravity_users/agents/skills, shared by Claude and Antigravity),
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
      'fixed/high-speed-replay-retrofit',
      'fixed/pill-clamp-hud-clearance',
      'fixed/unique_routes_to_experiences',
      'IMPLEMENTED_EPISODES/diver-b-emperor-penguin',
      'IMPLEMENTED_EPISODES/episode-06-orca-wave-wash-uplift',
      'IMPLEMENTED_EPISODES/episode-08-barreleye-fish',
      'IMPLEMENTED_EPISODES/episode-09-thresher-shark',
      'IMPLEMENTED_EPISODES/episode-11-blue-whale-gulp',
      'IMPLEMENTED_EPISODES/episode-12-marine-iguana',
      'IMPLEMENTED_EPISODES/episode-13-swordfish',
      'IMPLEMENTED_EPISODES/episode-14-cape-gannet',
      'IMPLEMENTED_EPISODES/episode-15-giant-cuttlefish',
      'IMPLEMENTED_EPISODES/episode-16-peacock-mantis-shrimp',
      'IMPLEMENTED_EPISODES/episode-17-reef-manta-ray',
      'IMPLEMENTED_EPISODES/episode-18-marbled-electric-ray',
      'IMPLEMENTED_EPISODES/episode-19-scalloped-hammerhead',
      'IMPLEMENTED_EPISODES/idea-11-chapter-jumper',
      'IMPLEMENTED_EPISODES/idea-13-landing-page',
      'IMPLEMENTED_EPISODES/idea-14-expedition-mini-globe',
      'IMPLEMENTED_EPISODES/idea-15-expedition-atlas-landing',
    ]);
    // Archived before the 2026-12-05 switch to /check-code; these keep their /grill-this row. Every later archive
    // needs a /check-code row whose verdict is a final PASS.
    const preSwitch = new Set([
      'fixed/atlas-mobile-world-view',
      'fixed/atlas-narrow-zoom-label-clearance',
      'fixed/atlas-pacific-coast-cluster',
      'fixed/episode-soundscape-richness',
      'fixed/hero-inspect-zoom',
      'fixed/ocean-reel-exit-fixes',
      'fixed/thresher-closeup-scale',
      'IMPLEMENTED_EPISODES/diver-a-leatherback-turtle',
      'IMPLEMENTED_EPISODES/episode-20-sailfish',
      'IMPLEMENTED_EPISODES/episode-21-giant-pacific-octopus',
      'IMPLEMENTED_EPISODES/episode-22-humboldt-squid',
      'IMPLEMENTED_EPISODES/screensaver-mode',
    ]);
    let checked = 0;
    for (const area of ['fixed', 'IMPLEMENTED_EPISODES']) {
      const dir = path.join(REPO_ROOT, 'plans', area);
      if (!fs.existsSync(dir)) continue;
      for (const slug of fs.readdirSync(dir).sort()) {
        const designPath = path.join(dir, slug, 'DESIGN.md');
        if (!fs.existsSync(designPath) || legacy.has(`${area}/${slug}`)) continue;
        const lines = fs.readFileSync(designPath, 'utf8').split('\n');
        const codeRow = lines.find((line) => /^\|\s*`\/check-code\b/.test(line));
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

  it('verifies pinned Stage 1 exemplar DESIGN.md folders exist in plans/', () => {
    for (const slug of ['episode-20-sailfish', 'episode-19-scalloped-hammerhead', 'episode-15-giant-cuttlefish']) {
      assert.ok(agentsMd.includes(slug), `AGENTS.md should reference pinned exemplar "${slug}"`);
      const inImplemented = fs.existsSync(path.join(REPO_ROOT, 'plans', 'IMPLEMENTED_EPISODES', slug, 'DESIGN.md'));
      const inFuture = fs.existsSync(path.join(REPO_ROOT, 'plans', 'FUTURE_EPISODES', slug, 'DESIGN.md'));
      assert.ok(
        inImplemented || inFuture,
        `pinned exemplar "${slug}/DESIGN.md" not found in IMPLEMENTED_EPISODES or FUTURE_EPISODES`,
      );
    }
  });

  it('keeps plans/fixes/FIX_TEMPLATE.md aligned with AGENTS.md and review skills', () => {
    const fixTemplatePath = path.join(REPO_ROOT, 'plans', 'fixes', 'FIX_TEMPLATE.md');
    assert.ok(fs.existsSync(fixTemplatePath), 'expected plans/fixes/FIX_TEMPLATE.md to exist');
    assert.ok(agentsMd.includes('plans/fixes/FIX_TEMPLATE.md'), 'AGENTS.md should link plans/fixes/FIX_TEMPLATE.md');
    const fixTemplateMd = fs.readFileSync(fixTemplatePath, 'utf8');
    assert.ok(fixTemplateMd.includes('Track A'), 'FIX_TEMPLATE.md should define Track A (UI / Routing / State)');
    assert.ok(fixTemplateMd.includes('Track B'), 'FIX_TEMPLATE.md should define Track B (Visual / Simulation / Retrofit)');
    for (const skillName of ['check-code', 'check-ui']) {
      assert.ok(fixTemplateMd.includes(`/${skillName}`), `FIX_TEMPLATE.md should include /${skillName} in verification`);
    }
    assert.doesNotMatch(fixTemplateMd, /\b(grill-this|audit-me)\b/, 'FIX_TEMPLATE.md still references a retired review skill');
  });

  it('enforces mandatory 2.5D in standards/template and requires new episodes in EPISODE_25D_ENABLED', async () => {
    const dimSpecMd = fs.readFileSync(path.join(standardsDir, 'dimensional-rendering-spec.md'), 'utf8');
    assert.doesNotMatch(dimSpecMd, /\(if 2\.5D\)/i, 'dimensional-rendering-spec.md must not qualify 2.5D items as optional');
    assert.doesNotMatch(templateMd, /\(if 2\.5D\)/i, 'DESIGN_TEMPLATE.md must not qualify 2.5D items as optional');

    const { EPISODE_CATALOG } = await import('../ts/episodes.js');
    const { EPISODE_25D_ENABLED } = await import('../ts/renderer.js');
    const legacy24 = new Set([
      'brinicle', 'hydrothermal', 'whalefall', 'dvm', 'bubble_net', 'orca_wave_wash',
      'brine_pool', 'barreleye_thief', 'thresher_whip', 'blue_whale_gulp', 'iguana_cold_dive',
      'swordfish_bullet_time', 'gannet_plunge_dive', 'cuttlefish_hypnosis', 'mantis_shrimp_strike',
      'manta_ricochet', 'electric_ray_battery', 'hammerhead_breath_hold', 'sailfish_invisible_sword',
      'octopus_long_watch', 'humboldt_squid_double_life', 'larvacean_mucus_palace',
      'coral_spawning', 'dolphin_mud_ring',
    ]);
    for (const ep of Object.values(EPISODE_CATALOG)) {
      if (!legacy24.has(ep.id)) {
        assert.ok(
          EPISODE_25D_ENABLED.has(ep.id),
          `new episode "${ep.id}" must be in EPISODE_25D_ENABLED from its first commit`,
        );
      }
    }
  });
});
