export function compareMetrics(before, after) {
  const pct = (b, a) => (b === 0 ? 0 : Math.round(((a - b) / b) * 100));
  return {
    violationsPerPr: { before: before.violationsPerPr, after: after.violationsPerPr, changePct: pct(before.violationsPerPr, after.violationsPerPr) },
    reworkCycles: { before: before.reworkCycles, after: after.reworkCycles, changePct: pct(before.reworkCycles, after.reworkCycles) },
    repeatedPrompts: { before: before.repeatedPrompts, after: after.repeatedPrompts, changePct: pct(before.repeatedPrompts, after.repeatedPrompts) },
    consistencyScore: { before: before.consistencyScore, after: after.consistencyScore, delta: after.consistencyScore - before.consistencyScore }
  };
}
