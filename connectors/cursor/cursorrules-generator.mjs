import fs from 'node:fs';
import path from 'node:path';
import { MekoClient } from '../../meko-sdk/src/client.mjs';

export function generateCursorRules(datapackPath = '.meko', outPath = '.cursorrules') {
  const client = new MekoClient({ datapackPath, agent: 'cursor' });
  const standards = client.standards.list();
  const memories = client.memory.list();
  const antiPatterns = client.memory.antiPatterns();

  const lines = [
    '# .cursorrules (Auto-generated from Meko Datapack)',
    '',
    '## Project Standards',
    ...standards.map((s) => `### ${s.name}\n${s.content.trim()}\n`),
    '## Learned Facts (Synced from Meko Memory)',
    ...memories.map((m) => `- **${m.key}** *(learned by ${m.agent})*: ${m.value}`),
    '',
    '## Anti-Patterns to Avoid',
    ...antiPatterns.map((ap) => `- [${ap.severity.toUpperCase()}] ${ap.message} (${ap.standard})`)
  ];

  fs.writeFileSync(path.resolve(outPath), lines.join('\n') + '\n', 'utf8');
  client.traces.emit('Generated .cursorrules from Meko datapack', 'datapack', 'cursor', { action: 'sync' });
  return outPath;
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('cursorrules-generator.mjs')) {
  const out = generateCursorRules(process.env.MEKO_DATAPACK_PATH || '.meko', '.cursorrules');
  console.log(`Generated ${out}`);
}
