import { MekoClient } from '../../meko-sdk/src/client.mjs';

export function generateOnboardingBrief(datapackPath = '.meko') {
  const client = new MekoClient({ datapackPath, agent: 'onboarding-agent' });
  const standards = client.standards.list();
  const decisions = client.decisions.list();
  const memories = client.memory.list();

  client.traces.emit('Generated onboarding brief for new contributor', 'datapack', 'onboarding-agent', {
    action: 'onboard'
  });

  return {
    summary: `Project has ${standards.length} standards, ${decisions.length} ADRs, and ${memories.length} learned facts.`,
    standards: standards.map((s) => s.name),
    decisions: decisions.map((d) => d.id),
    keyMemories: memories.map((m) => ({ key: m.key, value: m.value, learnedBy: m.agent }))
  };
}

if (process.argv[1]?.endsWith('onboard.mjs')) {
  console.log(JSON.stringify(generateOnboardingBrief(), null, 2));
}
