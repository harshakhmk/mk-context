import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { MekoClient } from '../meko-sdk/src/client.mjs';
import { generateCursorRules } from '../connectors/cursor/cursorrules-generator.mjs';
import { reviewFiles } from '../agents/pr-review-agent/review.mjs';
import { generateOnboardingBrief } from '../agents/onboarding-agent/onboard.mjs';
import { compareMetrics } from '../measurement/harness.mjs';

test('MekoClient cross-agent memory sharing & trace emission', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'meko-test-'));
  const claude = new MekoClient({ datapackPath: tmpDir, agent: 'claude-code' });
  claude.init('test-pack');
  claude.memory.add('error-pattern', 'Use Result<T, E> per ADR-003', ['auth', 'error']);

  const cursor = new MekoClient({ datapackPath: tmpDir, agent: 'cursor' });
  const results = cursor.memory.search('Result');
  assert.equal(results.length, 1);
  assert.equal(results[0].agent, 'claude-code');

  const trace = cursor.traces.emit('Applied Result<T, E>', 'ADR-003', 'cursor');
  assert.equal(trace.agent, 'cursor');
  assert.equal(cursor.traces.query({ agent: 'cursor' }).length, 1);
});

test('Cursor rules generator & PR review agent against real .meko datapack', () => {
  const datapackPath = path.resolve('.meko');
  const tmpOut = path.join(os.tmpdir(), 'test.cursorrules');
  generateCursorRules(datapackPath, tmpOut);
  const rulesText = fs.readFileSync(tmpOut, 'utf8');
  assert.match(rulesText, /UserProfileComponent/);

  const badFile = path.join(os.tmpdir(), 'bad-component.tsx');
  fs.writeFileSync(badFile, 'const el = document.getElementById("root");\n', 'utf8');
  const review = reviewFiles([badFile], datapackPath);
  assert.equal(review.approved, false);
  assert.equal(review.findings.length, 1);

  const brief = generateOnboardingBrief(datapackPath);
  assert.ok(brief.standards.length >= 2);
  assert.ok(brief.keyMemories.length >= 2);
});

test('Measurement harness computes before/after improvements', () => {
  const report = compareMetrics(
    { violationsPerPr: 10, reworkCycles: 4, repeatedPrompts: 12, consistencyScore: 40 },
    { violationsPerPr: 1, reworkCycles: 0, repeatedPrompts: 1, consistencyScore: 95 }
  );
  assert.equal(report.violationsPerPr.changePct, -90);
  assert.equal(report.reworkCycles.changePct, -100);
  assert.equal(report.consistencyScore.delta, 55);
});
