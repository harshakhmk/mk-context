import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export class MekoClient {
  constructor(options = {}) {
    this.datapackPath = path.resolve(options.datapackPath || process.env.MEKO_DATAPACK_PATH || '.meko');
    this.defaultAgent = options.agent || process.env.MEKO_AGENT_ID || 'unknown';
    this.sessionId = options.sessionId || process.env.MEKO_SESSION_ID || `sess-${Date.now()}`;
  }

  _ensureDir(dirPath) {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
  }

  _readJson(relPath, fallback = []) {
    const full = path.join(this.datapackPath, relPath);
    if (!fs.existsSync(full)) return fallback;
    return JSON.parse(fs.readFileSync(full, 'utf8'));
  }

  _writeJson(relPath, data) {
    const full = path.join(this.datapackPath, relPath);
    this._ensureDir(path.dirname(full));
    fs.writeFileSync(full, JSON.stringify(data, null, 2) + '\n', 'utf8');
  }

  init(name = 'project-memory') {
    const dirs = [
      'standards',
      'decisions',
      'memory/context-snapshots',
      'knowledge-base/docs',
      'traces',
      'agents',
      'hooks'
    ];
    for (const d of dirs) {
      this._ensureDir(path.join(this.datapackPath, d));
    }
    const datapackFile = path.join(this.datapackPath, 'datapack.yaml');
    if (!fs.existsSync(datapackFile)) {
      fs.writeFileSync(
        datapackFile,
        `version: "1.0"\nname: "${name}"\ncreated: "${new Date().toISOString().slice(0, 10)}"\nagents:\n  - claude-code\n  - cursor\n  - codex\n`,
        'utf8'
      );
    }
    if (!fs.existsSync(path.join(this.datapackPath, 'memory/learned-facts.json'))) {
      this._writeJson('memory/learned-facts.json', []);
    }
    if (!fs.existsSync(path.join(this.datapackPath, 'memory/anti-patterns.json'))) {
      this._writeJson('memory/anti-patterns.json', []);
    }
    return { ok: true, datapackPath: this.datapackPath };
  }

  validate() {
    const required = ['datapack.yaml', 'standards', 'decisions', 'memory', 'traces', 'agents'];
    const missing = required.filter((item) => !fs.existsSync(path.join(this.datapackPath, item)));
    return { valid: missing.length === 0, missing, datapackPath: this.datapackPath };
  }

  memory = {
    add: (key, value, tags = [], agent = this.defaultAgent, source = 'explicit') => {
      const facts = this._readJson('memory/learned-facts.json', []);
      const entry = {
        id: `mem-${crypto.randomUUID().slice(0, 8)}`,
        key,
        value,
        tags: Array.isArray(tags) ? tags : [],
        agent,
        session_id: this.sessionId,
        timestamp: new Date().toISOString(),
        confidence: 1.0,
        source
      };
      const existingIdx = facts.findIndex((f) => f.key === key);
      if (existingIdx >= 0) {
        facts[existingIdx] = entry;
      } else {
        facts.push(entry);
      }
      this._writeJson('memory/learned-facts.json', facts);
      return entry;
    },

    search: (query, limit = 5) => {
      const facts = this._readJson('memory/learned-facts.json', []);
      const q = String(query || '').toLowerCase();
      if (!q) return facts.slice(0, limit);
      const scored = facts
        .map((f) => {
          const hay = `${f.key} ${f.value} ${(f.tags || []).join(' ')}`.toLowerCase();
          const score = hay.includes(q) ? 2 : q.split(/\s+/).filter((w) => w && hay.includes(w)).length;
          return { f, score };
        })
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score);
      return scored.slice(0, limit).map((x) => x.f);
    },

    list: (agent = null) => {
      const facts = this._readJson('memory/learned-facts.json', []);
      return agent ? facts.filter((f) => f.agent === agent) : facts;
    },

    antiPatterns: () => {
      return this._readJson('memory/anti-patterns.json', []);
    }
  };

  standards = {
    list: () => {
      const dir = path.join(this.datapackPath, 'standards');
      if (!fs.existsSync(dir)) return [];
      return fs.readdirSync(dir).map((file) => ({
        name: file.replace(/\.(md|yaml|json)$/, ''),
        file,
        content: fs.readFileSync(path.join(dir, file), 'utf8')
      }));
    },

    get: (category) => {
      const all = this.standards.list();
      return all.find((s) => s.name === category || s.file.startsWith(category)) || null;
    }
  };

  decisions = {
    list: () => {
      const dir = path.join(this.datapackPath, 'decisions');
      if (!fs.existsSync(dir)) return [];
      return fs
        .readdirSync(dir)
        .filter((f) => f.endsWith('.md'))
        .map((file) => ({
          id: file.split('-').slice(0, 2).join('-').toUpperCase(),
          file,
          content: fs.readFileSync(path.join(dir, file), 'utf8')
        }));
    },

    get: (adrId) => {
      const norm = adrId.toLowerCase();
      return this.decisions.list().find((d) => d.id.toLowerCase() === norm || d.file.toLowerCase().includes(norm)) || null;
    }
  };

  traces = {
    emit: (decisionMade, standardConsulted = null, agent = this.defaultAgent, extra = {}) => {
      const tracesDir = path.join(this.datapackPath, 'traces');
      this._ensureDir(tracesDir);
      const entry = {
        id: `tr-${crypto.randomUUID().slice(0, 8)}`,
        agent,
        session_id: this.sessionId,
        timestamp: new Date().toISOString(),
        action: extra.action || 'decision',
        file_path: extra.filePath || null,
        decision_made: decisionMade,
        standard_consulted: standardConsulted,
        memory_recalled: extra.memoryRecalled || [],
        outcome: extra.outcome || 'success'
      };
      const logFile = path.join(tracesDir, 'traces.jsonl');
      fs.appendFileSync(logFile, JSON.stringify(entry) + '\n', 'utf8');
      return entry;
    },

    query: (filter = {}) => {
      const logFile = path.join(this.datapackPath, 'traces/traces.jsonl');
      if (!fs.existsSync(logFile)) return [];
      const lines = fs.readFileSync(logFile, 'utf8').trim().split('\n').filter(Boolean);
      let entries = lines.map((l) => JSON.parse(l));
      if (filter.agent) entries = entries.filter((e) => e.agent === filter.agent);
      if (filter.outcome) entries = entries.filter((e) => e.outcome === filter.outcome);
      return entries;
    }
  };

  agents = {
    connect: (agentName) => {
      const agentsDir = path.join(this.datapackPath, 'agents');
      this._ensureDir(agentsDir);
      const cfgPath = path.join(agentsDir, `${agentName}.yaml`);
      fs.writeFileSync(
        cfgPath,
        `agent: "${agentName}"\nconnected_at: "${new Date().toISOString()}"\ndatapack: "${this.datapackPath}"\nstatus: "connected"\n`,
        'utf8'
      );
      return { agent: agentName, status: 'connected', configPath: cfgPath };
    },

    status: () => {
      const agentsDir = path.join(this.datapackPath, 'agents');
      if (!fs.existsSync(agentsDir)) return [];
      return fs.readdirSync(agentsDir).map((f) => ({
        agent: f.replace(/\.yaml$/, ''),
        config: fs.readFileSync(path.join(agentsDir, f), 'utf8')
      }));
    }
  };

  context = {
    prime: (task, agent = this.defaultAgent) => {
      const standards = this.standards.list();
      const decisions = this.decisions.list();
      const memories = this.memory.search(task, 10);
      const antiPatterns = this.memory.antiPatterns();
      this.traces.emit(`Primed context for task: ${task}`, 'datapack', agent, {
        action: 'context_prime',
        memoryRecalled: memories.map((m) => m.key)
      });
      return { agent, task, standards, decisions, memories, antiPatterns };
    }
  };
}
