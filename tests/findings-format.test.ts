import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { repoRoot } from './helpers/repo.js';

const EXPECTED_HEADER = ['#', 'Bug', 'Where', "What's wrong", 'How to see it', 'Likely cause'];
const PERMANENT_ID_RE = /^[CGOBXK]\.\d{12}$/;
const LEGACY_ID_RE = /^F\d+$/;
const LEGACY_CUTOFF = 20261228;

function plain(cell: string): string {
  return cell.replace(/[`]|\*\*/g, '').trim();
}

function splitRow(line: string): string[] {
  const body = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  const balanced = (body.match(/`/g) ?? []).length % 2 === 0;
  const cells = [''];
  let code = false;
  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i];
    if (ch === '\\' && body[i + 1] === '|') {
      cells[cells.length - 1] += '|';
      i += 1;
      continue;
    }
    if (ch === '`' && balanced) code = !code;
    if (ch === '|' && !code) cells.push('');
    else cells[cells.length - 1] += ch;
  }
  return cells.map((c) => c.trim());
}

interface ParsedTable {
  header: string[];
  rows: string[][];
  endLine: number;
}

function parseTables(text: string): ParsedTable[] {
  const lines = text.split('\n');
  const out: ParsedTable[] = [];
  let fence = false;
  let table: ParsedTable | null = null;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (/^\s*(```|~~~)/.test(line)) {
      fence = !fence;
      table = null;
      continue;
    }
    if (fence) continue;
    if (line.trim().startsWith('|')) {
      const cells = splitRow(line);
      if (!table) {
        table = { header: cells.map(plain), rows: [], endLine: i };
        out.push(table);
      } else {
        table.endLine = i;
        if (!cells.every((c) => /^:?-+:?$/.test(c))) {
          table.rows.push(cells);
        }
      }
    } else {
      table = null;
    }
  }
  return out;
}

function allowsLegacyIds(folderName: string): boolean {
  const m = /^(20\d{6})-/.exec(folderName);
  return m !== null && Number(m[1]) < LEGACY_CUTOFF;
}

export function validateFindingsMarkdown(relPath: string, folderName: string, text: string): string[] {
  const tables = parseTables(text);
  const totalRows = tables.reduce((sum, t) => sum + t.rows.length, 0);
  if (totalRows === 0) return [];

  const errors: string[] = [];
  const legacyAllowed = allowsLegacyIds(folderName);
  const lines = text.split('\n');

  for (const table of tables) {
    if (table.rows.length === 0) continue;
    const headerMatches =
      table.header.length === EXPECTED_HEADER.length &&
      table.header.every((col, idx) => col.toLowerCase() === EXPECTED_HEADER[idx].toLowerCase());
    if (!headerMatches) {
      errors.push(
        `${relPath}: table header [${table.header.join(' | ')}] does not match required [${EXPECTED_HEADER.join(' | ')}]`,
      );
      continue;
    }

    const belowTable = lines.slice(table.endLine + 1).join('\n');
    for (let idx = 0; idx < table.rows.length; idx += 1) {
      const row = table.rows[idx];
      const id = plain(row[0] ?? '');
      const validId = PERMANENT_ID_RE.test(id) || (legacyAllowed && LEGACY_ID_RE.test(id));
      if (!validId) {
        errors.push(
          `${relPath}: row ${idx + 1} (${id || 'empty'}) must start with a permanent Bug ID${legacyAllowed ? ' (or F<n> for lists before 2026-12-28)' : ''}`,
        );
        continue;
      }
      const escId = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const sourceRe = new RegExp(`^- \\*\\*${escId}:\\*\\*[ \\t]+\\S`, 'm');
      if (!sourceRe.test(belowTable)) {
        errors.push(`${relPath}: row ${id} is missing its source line (\`- **${id}:** …\`) below the table`);
      }
    }
  }

  return errors;
}

describe('findings.md format (sweep-qualify)', () => {
  it('accepts valid permanent IDs, pre-2026-12-28 F<n> IDs, and files without rows', () => {
    const valid = [
      '# Findings: sample, 2026-12-30',
      '',
      '| # | Bug | Where | What\'s wrong | How to see it | Likely cause |',
      '| :-- | :--- | :--- | :--- | :--- | :--- |',
      '| G.261230101010 | Label clipped | Atlas | text clips | open Atlas | not looked into |',
      '',
      '- **G.261230101010:** `sample` /check-ui S1, was there before',
      '',
    ].join('\n');
    assert.deepEqual(validateFindingsMarkdown('plans/fixes/findings/20261230-sample/findings.md', '20261230-sample', valid), []);

    const legacy = valid.replaceAll('G.261230101010', 'F1');
    assert.deepEqual(validateFindingsMarkdown('plans/fixes/findings/20261227-old/findings.md', '20261227-old', legacy), []);
    assert.deepEqual(validateFindingsMarkdown('plans/fixes/findings/20261230-empty/findings.md', '20261230-empty', '# Findings\n\nNone.\n'), []);
  });

  it('rejects wrong columns, missing source lines, and legacy IDs on 2026-12-28+', () => {
    const wrongCols = '# Findings\n\n| ID | Description |\n| :-- | :-- |\n| F1 | Bad table |\n';
    const colErrs = validateFindingsMarkdown('plans/fixes/findings/20261229-bad/findings.md', '20261229-bad', wrongCols);
    assert.equal(colErrs.length, 1);
    assert.match(colErrs[0], /20261229-bad\/findings\.md.*does not match required/);

    const missingSource = [
      '# Findings',
      '',
      '| # | Bug | Where | What\'s wrong | How to see it | Likely cause |',
      '| :-- | :--- | :--- | :--- | :--- | :--- |',
      '| G.261230101010 | No source | Atlas | x | y | z |',
      '',
    ].join('\n');
    const srcErrs = validateFindingsMarkdown('plans/fixes/findings/20261230-nosrc/findings.md', '20261230-nosrc', missingSource);
    assert.equal(srcErrs.length, 1);
    assert.match(srcErrs[0], /20261230-nosrc\/findings\.md.*G\.261230101010.*missing its source line/);

    const badLegacy = missingSource.replace('G.261230101010', 'F1') + '\n- **F1:** `x` /check-code N1, was there before\n';
    const idErrs = validateFindingsMarkdown('plans/fixes/findings/20261228-new/findings.md', '20261228-new', badLegacy);
    assert.equal(idErrs.length, 1);
    assert.match(idErrs[0], /20261228-new\/findings\.md.*F1.*permanent Bug ID/);
  });

  it('validates every plans/fixes/findings/*/findings.md in the repo', () => {
    const root = repoRoot();
    const findingsDir = path.join(root, 'plans', 'fixes', 'findings');
    if (!fs.existsSync(findingsDir)) return;

    const allErrors: string[] = [];
    for (const entry of fs.readdirSync(findingsDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (!entry.isDirectory()) continue;
      const file = path.join(findingsDir, entry.name, 'findings.md');
      if (!fs.existsSync(file)) continue;
      const rel = path.relative(root, file);
      const text = fs.readFileSync(file, 'utf8');
      allErrors.push(...validateFindingsMarkdown(rel, entry.name, text));
    }

    assert.deepEqual(allErrors, [], `Invalid findings.md format:\n- ${allErrors.join('\n- ')}`);
  });
});
