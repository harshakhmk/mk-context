#!/usr/bin/env node
import { MekoClient } from '../src/client.mjs';

const args = process.argv.slice(2);
const [cmd, sub, ...rest] = args;

function getFlag(name, fallback = null) {
  const idx = args.indexOf(name);
  if (idx >= 0 && idx + 1 < args.length) return args[idx + 1];
  return fallback;
}

const client = new MekoClient({
  datapackPath: getFlag('--datapack', process.env.MEKO_DATAPACK_PATH || '.meko'),
  agent: getFlag('--agent', process.env.MEKO_AGENT_ID || 'cli')
});

function out(data) {
  console.log(JSON.stringify(data, null, 2));
}

switch (cmd) {
  case 'init':
    out(client.init(getFlag('--name', 'project-memory')));
    break;
  case 'validate':
    out(client.validate());
    break;
  case 'memory':
    if (sub === 'add') {
      const key = rest[0];
      const value = rest[1];
      const tags = (getFlag('--tags', '') || '').split(',').filter(Boolean);
      out(client.memory.add(key, value, tags));
    } else if (sub === 'search') {
      out(client.memory.search(rest[0] || '', Number(getFlag('--limit', '5'))));
    } else if (sub === 'list') {
      out(client.memory.list(getFlag('--agent', null)));
    } else {
      console.error('Usage: meko memory <add|search|list>');
      process.exit(1);
    }
    break;
  case 'standards':
    if (sub === 'list') out(client.standards.list().map((s) => s.name));
    else if (sub === 'get') out(client.standards.get(rest[0]));
    else {
      console.error('Usage: meko standards <list|get>');
      process.exit(1);
    }
    break;
  case 'decision':
    if (sub === 'list') out(client.decisions.list().map((d) => ({ id: d.id, file: d.file })));
    else if (sub === 'get') out(client.decisions.get(rest[0]));
    else {
      console.error('Usage: meko decision <list|get>');
      process.exit(1);
    }
    break;
  case 'trace':
    if (sub === 'emit') {
      out(client.traces.emit(getFlag('--decision', ''), getFlag('--standard', null)));
    } else if (sub === 'query') {
      out(client.traces.query({ agent: getFlag('--agent', null) }));
    } else {
      console.error('Usage: meko trace <emit|query>');
      process.exit(1);
    }
    break;
  case 'agent':
    if (sub === 'connect') out(client.agents.connect(rest[0]));
    else if (sub === 'status') out(client.agents.status());
    else {
      console.error('Usage: meko agent <connect|status>');
      process.exit(1);
    }
    break;
  case 'context':
    if (sub === 'prime') out(client.context.prime(getFlag('--task', 'general')));
    else {
      console.error('Usage: meko context prime --task "..."');
      process.exit(1);
    }
    break;
  default:
    console.log('Meko CLI - Commands: init, validate, memory, standards, decision, trace, agent, context');
}
