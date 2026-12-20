'use strict';

const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const identifier = value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:@/+-]{0,159}$/.test(value)
  && !/^sk-[A-Za-z0-9_-]{20,}$/.test(value);

async function record() {
  const chunks = [];
  let size = 0;
  for await (const chunk of process.stdin) {
    size += chunk.length;
    if (size > 65536) return;
    chunks.push(chunk);
  }
  const { hook_event_name: event, cwd, session_id, agent_id, agent_type } = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if (!['SubagentStart', 'SubagentStop'].includes(event) || !identifier(session_id) || !identifier(agent_type)
    || (agent_id != null && !identifier(agent_id)) || !path.isAbsolute(cwd) || fs.realpathSync.native(cwd) !== root) return;
  const observation = { event, session_id, agent_type, agent_id: agent_id ?? null,
    ...(agent_id == null ? { identity_scope: 'role' } : {}), occurred_at: new Date().toISOString(), completion_authority: false };
  const directory = path.join(root, '.lazytrae/logs');
  if (fs.realpathSync.native(directory) !== directory) return;
  const target = path.join(directory, 'native-workers.jsonl');
  const flags = fs.constants;
  const fd = fs.openSync(target, flags.O_CREAT | flags.O_WRONLY | flags.O_APPEND | flags.O_NOFOLLOW | flags.O_NONBLOCK, 0o600);
  try {
    const stat = fs.fstatSync(fd);
    const line = JSON.stringify(observation) + '\n';
    if (stat.isFile() && stat.nlink === 1) fs.writeSync(fd, line);
  } finally { fs.closeSync(fd); }
}

// Native hooks are advisory. A skipped observation cannot interrupt a worker.
record().catch(() => {});
