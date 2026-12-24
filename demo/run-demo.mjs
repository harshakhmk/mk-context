import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { MekoClient } from '../meko-sdk/src/client.mjs';
import { generateCursorRules } from '../connectors/cursor/cursorrules-generator.mjs';
import { reviewFiles } from '../agents/pr-review-agent/review.mjs';
import { generateOnboardingBrief } from '../agents/onboarding-agent/onboard.mjs';
import { compareMetrics } from '../measurement/harness.mjs';

const datapackPath = path.resolve('.meko');

console.log('=== ContextCon Challenge 01: One Memory, Every Coding Agent ===\n');

// 1. Claude Code learns a new convention
const claude = new MekoClient({ datapackPath, agent: 'claude-code' });
const learned = claude.memory.add(
  'profile-component-pattern',
  'Use Compound Component pattern for UserProfileComponent per ADR-001',
  ['react', 'profile', 'adr-001']
);
claude.traces.emit('Saved profile-component-pattern to Meko memory', 'ADR-001', 'claude-code');
console.log('[1] Claude Code learned:', learned.key, '->', learned.value);

// 2. Cursor syncs .cursorrules and recalls the memory
const cursor = new MekoClient({ datapackPath, agent: 'cursor' });
const recalled = cursor.memory.search('profile');
const cursorRulesPath = path.join(os.tmpdir(), 'demo.cursorrules');
generateCursorRules(datapackPath, cursorRulesPath);
console.log('[2] Cursor recalled:', recalled[0]?.value);
console.log('    Synced .cursorrules to:', cursorRulesPath);

// 3. Codex primes context for backend implementation
const codex = new MekoClient({ datapackPath, agent: 'codex' });
const primed = codex.context.prime('implement /api/user-profiles');
console.log(`[3] Codex primed: ${primed.standards.length} standards, ${primed.decisions.length} ADRs, ${primed.memories.length} memories`);

// 4. PR Review Agent checks a clean file
const cleanFile = path.join(os.tmpdir(), 'UserProfileComponent.tsx');
fs.writeFileSync(cleanFile, 'export function UserProfileComponent() { return { ok: true }; }\n', 'utf8');
const review = reviewFiles([cleanFile], datapackPath);
console.log('[4] PR Review Agent:', review.approved ? 'APPROVED' : 'BLOCKED', `(${review.findings.length} findings)`);

// 5. Onboarding Agent briefs a new contributor
const brief = generateOnboardingBrief(datapackPath);
console.log('[5] Onboarding Agent:', brief.summary);

// 6. Before/After Measurement Report
const report = compareMetrics(
  { violationsPerPr: 10, reworkCycles: 4, repeatedPrompts: 12, consistencyScore: 40 },
  { violationsPerPr: 1, reworkCycles: 0, repeatedPrompts: 1, consistencyScore: 95 }
);
console.log('[6] Before vs After Report:', JSON.stringify(report, null, 2));
