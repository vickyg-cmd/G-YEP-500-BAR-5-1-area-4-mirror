// Experiment 03: how do we store a workflow, one row per node or one JSONB document (issue #63)?
// Run:
//   export RESEARCH_DB_PASSWORD=any-local-value
//   docker compose up -d --wait && npm install && npm start
//   docker compose down
// Measures: which broken workflows the database refuses by itself (as if our code had a bug),
// the cost of saving, and the cost of "which workflows use node type X" (needed by ENG-ADMIN and SYS-OBS).

import pg from 'pg';
import os from 'node:os';

const db = new pg.Client({
  host: '127.0.0.1', port: 5433, user: 'research', database: 'research',
  password: process.env.RESEARCH_DB_PASSWORD,
});
await db.connect();

const SCHEMA = `
DROP TABLE IF EXISTS workflow_nodes, workflows, workflows_json, users;
CREATE TABLE users (id serial PRIMARY KEY, username text UNIQUE NOT NULL);

-- Model 1: one row per node
CREATE TABLE workflows (
  id serial PRIMARY KEY,
  user_id int NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name text NOT NULL,
  enabled boolean NOT NULL DEFAULT true
);
CREATE TABLE workflow_nodes (
  id serial PRIMARY KEY,
  workflow_id int NOT NULL REFERENCES workflows(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('trigger', 'reaction', 'condition')),
  branch text NOT NULL CHECK (branch IN ('main', 'then', 'else')),
  position int NOT NULL CHECK (position >= 0),
  type text NOT NULL,
  params jsonb NOT NULL DEFAULT '{}',
  UNIQUE (workflow_id, branch, position),
  -- the trigger is always the first node of the main chain
  CHECK (kind <> 'trigger' OR (branch = 'main' AND position = 0)),
  -- a condition only sits in the main chain, so it can never be nested in a branch
  CHECK (kind <> 'condition' OR branch = 'main')
);
-- at most one trigger and at most one condition per workflow
CREATE UNIQUE INDEX one_trigger ON workflow_nodes (workflow_id) WHERE kind = 'trigger';
CREATE UNIQUE INDEX one_condition ON workflow_nodes (workflow_id) WHERE kind = 'condition';
CREATE INDEX nodes_by_type ON workflow_nodes (type);

-- Model 2: one JSONB document per workflow, with the checks JSONB allows without custom functions
CREATE TABLE workflows_json (
  id serial PRIMARY KEY,
  user_id int NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name text NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  definition jsonb NOT NULL CHECK (
    jsonb_typeof(definition -> 'trigger') = 'object'
    AND jsonb_typeof(definition -> 'steps') = 'array')
);
CREATE INDEX json_definition ON workflows_json USING gin (definition jsonb_path_ops);
`;
await db.query(SCHEMA);
const { rows: [user] } = await db.query("INSERT INTO users (username) VALUES ('fran') RETURNING id");

// ---------- helpers ----------
async function attempt(sql, params) {
  try {
    await db.query('BEGIN');
    await sql(params);
    await db.query('ROLLBACK');
    return 'accepted';
  } catch (error) {
    await db.query('ROLLBACK');
    return `REFUSED (${error.constraint ?? error.code})`;
  }
}

async function insertTables(nodes) {
  const { rows: [wf] } = await db.query(
    'INSERT INTO workflows (user_id, name) VALUES ($1, $2) RETURNING id', [user.id, 'test']);
  for (const n of nodes) {
    await db.query(
      'INSERT INTO workflow_nodes (workflow_id, kind, branch, position, type) VALUES ($1, $2, $3, $4, $5)',
      [n.workflow ?? wf.id, n.kind, n.branch, n.position, n.type]);
  }
}

async function insertJson(definition) {
  await db.query(
    'INSERT INTO workflows_json (user_id, name, definition) VALUES ($1, $2, $3)',
    [user.id, 'test', definition]);
}

const T = { kind: 'trigger', branch: 'main', position: 0, type: 'gmail.new_mail' };
const R = (branch, position) => ({ kind: 'reaction', branch, position, type: 'discord.send' });
const C = (branch, position) => ({ kind: 'condition', branch, position, type: 'condition' });
const trig = { type: 'gmail.new_mail' };
const react = { kind: 'reaction', type: 'discord.send' };
const cond = (thenSteps = [react], elseSteps = []) => ({ kind: 'condition', then: thenSteps, else: elseSteps });

// The same broken workflows, written in each model, inserted directly as if our validation had a bug.
const cases = [
  ['valid: trigger, reaction, condition with 1 reaction per branch',
    [T, R('main', 1), C('main', 2), R('then', 0), R('else', 0)],
    { trigger: trig, steps: [react, cond([react], [react])] }],
  ['two triggers',
    [T, { ...T, position: 1 }, R('main', 2)],
    { trigger: [trig, trig], steps: [react] }],
  ['two conditions',
    [T, C('main', 1), C('main', 2), R('then', 0)],
    { trigger: trig, steps: [cond(), cond()] }],
  ['condition nested inside a branch',
    [T, C('main', 1), C('then', 0), R('else', 0)],
    { trigger: trig, steps: [cond([cond()], [react])] }],
  ['unknown node kind',
    [T, { ...R('main', 1), kind: 'banana' }],
    { trigger: trig, steps: [{ kind: 'banana', type: 'x' }] }],
  ['two nodes at the same place',
    [T, R('main', 1), R('main', 1)],
    null],
  ['node of a workflow that does not exist',
    [T, { ...R('main', 1), workflow: 999999 }],
    null],
  ['branch nodes but no condition',
    [T, R('main', 1), R('then', 0)],
    { trigger: trig, steps: [react, { ...react, branch: 'then' }] }],
  ['reaction after the condition in the main chain (branches must end the workflow)',
    [T, C('main', 1), R('main', 2), R('then', 0)],
    { trigger: trig, steps: [cond(), react] }],
];

console.log(`Machine: ${os.cpus()[0].model}, Node ${process.version}, PostgreSQL 17 in Docker`);
console.log(`Date: ${new Date().toISOString()}\n`);
console.log('1. Broken workflows inserted directly, without our validation code');
for (const [label, nodes, json] of cases) {
  const tables = await attempt(insertTables, nodes);
  const jsonResult = json ? await attempt(insertJson, json) : 'not applicable (no separate rows)';
  console.log(`   ${label}\n      rows  : ${tables}\n      JSONB : ${jsonResult}`);
}

// ---------- 2. Saving cost ----------
function median(times) {
  times.sort((a, b) => a - b);
  return times[Math.floor(times.length / 2)].toFixed(3);
}
async function timeSaves(save, runs = 300) {
  const times = [];
  for (let i = 0; i < runs; i++) {
    const start = performance.now();
    await db.query('BEGIN');
    await save();
    await db.query('COMMIT');
    times.push(performance.now() - start);
  }
  return median(times);
}

function workflowRows(reactions) {
  return [T, ...Array.from({ length: reactions }, (_, i) => R('main', i + 1))];
}
async function saveRowsBatched(nodes) {
  // what the server will do: the workflow, then all its nodes in ONE insert, in one transaction
  const { rows: [wf] } = await db.query(
    'INSERT INTO workflows (user_id, name) VALUES ($1, $2) RETURNING id', [user.id, 'bench']);
  const values = [];
  const params = [];
  nodes.forEach((n, i) => {
    const b = i * 5;
    values.push(`($${b + 1}, $${b + 2}, $${b + 3}, $${b + 4}, $${b + 5})`);
    params.push(wf.id, n.kind, n.branch, n.position, n.type);
  });
  await db.query(
    `INSERT INTO workflow_nodes (workflow_id, kind, branch, position, type) VALUES ${values.join(', ')}`, params);
}

console.log('\n2. Saving one workflow (one transaction), median of 300, in ms');
for (const reactions of [1, 4, 20, 200]) {
  const rows = await timeSaves(() => saveRowsBatched(workflowRows(reactions)));
  const json = await timeSaves(() => insertJson({ trigger: trig, steps: Array(reactions).fill(react) }));
  console.log(`   ${String(reactions).padStart(3)} reactions: rows ${rows} ms, JSONB ${json} ms`);
}

// ---------- 3. Which workflows use a given node type? ----------
// 10 000 workflows of 6 nodes; 1 in 100 uses "slack.post" inside a condition branch.
await db.query('TRUNCATE workflows, workflows_json RESTART IDENTITY CASCADE');
await db.query(`
  INSERT INTO workflows (user_id, name) SELECT $1, 'wf' || g FROM generate_series(1, 10000) g;
  INSERT INTO workflow_nodes (workflow_id, kind, branch, position, type)
    SELECT id, 'trigger', 'main', 0, 'gmail.new_mail' FROM workflows
    UNION ALL SELECT id, 'reaction', 'main', 1, 'discord.send' FROM workflows
    UNION ALL SELECT id, 'reaction', 'main', 2, 'drive.store' FROM workflows
    UNION ALL SELECT id, 'condition', 'main', 3, 'condition' FROM workflows
    UNION ALL SELECT id, 'reaction', 'then', 0, CASE WHEN id % 100 = 0 THEN 'slack.post' ELSE 'discord.send' END FROM workflows
    UNION ALL SELECT id, 'reaction', 'else', 0, 'drive.store' FROM workflows;
  INSERT INTO workflows_json (user_id, name, definition)
    SELECT $1, 'wf' || g, jsonb_build_object(
      'trigger', jsonb_build_object('type', 'gmail.new_mail'),
      'steps', jsonb_build_array(
        jsonb_build_object('kind', 'reaction', 'type', 'discord.send'),
        jsonb_build_object('kind', 'reaction', 'type', 'drive.store'),
        jsonb_build_object('kind', 'condition',
          'then', jsonb_build_array(jsonb_build_object('kind', 'reaction',
                    'type', CASE WHEN g % 100 = 0 THEN 'slack.post' ELSE 'discord.send' END)),
          'else', jsonb_build_array(jsonb_build_object('kind', 'reaction', 'type', 'drive.store')))))
    FROM generate_series(1, 10000) g;
  ANALYZE;`.replaceAll('$1', String(user.id)));

const queries = {
  'rows ': "SELECT DISTINCT workflow_id FROM workflow_nodes WHERE type = 'slack.post'",
  'JSONB, top-level containment (misses branches)': `SELECT id FROM workflows_json WHERE definition @> '{"steps":[{"type":"slack.post"}]}'`,
  'JSONB, jsonpath at any depth (correct)': `SELECT id FROM workflows_json WHERE definition @? '$.** ? (@.type == "slack.post")'`,
};
console.log('\n3. "Which workflows use slack.post?" over 10 000 workflows, median of 50');
for (const [label, sql] of Object.entries(queries)) {
  const times = [];
  let count = 0;
  for (let i = 0; i < 50; i++) {
    const start = performance.now();
    count = (await db.query(sql)).rowCount;
    times.push(performance.now() - start);
  }
  console.log(`   ${label}: ${count} found, ${median(times)} ms`);
}

// ---------- 4. Deleting the user removes everything ----------
await db.query('DELETE FROM users WHERE id = $1', [user.id]);
const { rows: [left] } = await db.query(`SELECT
  (SELECT count(*) FROM workflows)::int AS workflows,
  (SELECT count(*) FROM workflow_nodes)::int AS nodes,
  (SELECT count(*) FROM workflows_json)::int AS json`);
console.log(`\n4. After deleting the user: ${left.workflows} workflows, ${left.nodes} nodes, ${left.json} JSONB workflows left`);

await db.end();
