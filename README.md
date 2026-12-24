# One Memory, Every Coding Agent (Meko — ContextCon Challenge 01)

> **Teach the standard once. Every coding agent follows it.**

A unified project memory system built on a single `.meko/` datapack so **Claude Code**, **Cursor**, **Codex**, and automated **PR Review** & **Onboarding** agents share the same standards, Architecture Decision Records (ADRs), learned facts, and decision traces.

---

## Problem
Engineering teams use multiple coding agents simultaneously, but each starts from zero context. Rules files (`CLAUDE.md`, `.cursorrules`, `.codex/config`) drift apart, architecture decisions made in one session are lost to the next, and new contributors repeat old mistakes.

## Solution Architecture
- **v0 (Before Meko)**: `diagrams/meko-architecture-v0.html` — Isolated agents reading stale, drifting rule files.
- **v1 (After Meko)**: `diagrams/meko-architecture-v1.html` — Single `.meko/` datapack connected to all agents via the **Meko Agent Connect Layer** (hooks, `.cursorrules` sync, context priming, and trace emission).

```
.meko/
├── datapack.yaml              # Datapack metadata & connected agents
├── standards/                 # style-guide.md, api-conventions.md
├── decisions/                 # ADRs (adr-003-auth-strategy.md, index.yaml)
├── memory/                    # learned-facts.json, anti-patterns.json
├── traces/                    # traces.jsonl (agent decision audit log)
└── agents/                    # claude-code.yaml, cursor.yaml, codex.yaml
```

---

## Quick Start

**Prerequisites**: Node.js 20+ (no external dependencies required).

```bash
# 1. Validate the .meko/ datapack
node meko-sdk/cli/index.mjs validate

# 2. Check connected agents
node meko-sdk/cli/index.mjs agent status

# 3. Run the end-to-end multi-agent demo
node demo/run-demo.mjs

# 4. Run the test suite
node --test test/meko.test.mjs
```

---

## What the Demo Shows (`demo/run-demo.mjs`)
1. **Claude Code** learns a new convention (`profile-component-pattern`) into `.meko/memory/learned-facts.json` and emits a trace.
2. **Cursor** recalls the learned memory and auto-generates `.cursorrules` via `connectors/cursor/cursorrules-generator.mjs`.
3. **Codex** primes its task context (`standards`, `ADRs`, `memories`) via `MekoClient.context.prime`.
4. **PR Review Agent** (`agents/pr-review-agent/review.mjs`) validates code against `.meko/memory/anti-patterns.json` and emits a review trace.
5. **Onboarding Agent** (`agents/onboarding-agent/onboard.mjs`) generates a project brief for new contributors.
6. **Measurement Harness** (`measurement/harness.mjs`) computes before/after metrics.

---

## Before vs. After Metrics

| Metric | Before Meko (v0) | After Meko (v1) | Improvement |
|---|---:|---:|---:|
| Rule violations per PR | 10 | 1 | **-90%** |
| Rework cycles per feature | 4 | 0 | **-100%** |
| Repeated prompts per session | 12 | 1 | **-92%** |
| Cross-agent consistency score | 40% | 95% | **+55 pts** |

---

## Project Structure
- `meko-sdk/` — Core `MekoClient` SDK and `meko` CLI
- `connectors/` — Claude Code hooks, Cursor `.cursorrules` generator, Codex wrapper
- `agents/` — Automated PR Review Agent and Onboarding Agent
- `measurement/` — Before/after metrics harness
- `diagrams/` — Self-contained HTML/SVG architecture diagrams (`v0` and `v1`)
- `demo/` — End-to-end multi-agent lifecycle demo
- `test/` — `node:test` unit and integration suite
