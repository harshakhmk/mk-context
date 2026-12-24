import { MekoClient } from '../../../meko-sdk/src/client.mjs';

const client = new MekoClient({ agent: 'claude-code' });
const antiPatterns = client.memory.antiPatterns();
const memories = client.memory.list();

console.log(`[Meko Pre-Edit Hook] Loaded ${memories.length} memories and ${antiPatterns.length} anti-patterns for claude-code.`);
client.traces.emit('Pre-edit standards check', 'standards/style-guide.md', 'claude-code', { action: 'hook_pre_edit' });
