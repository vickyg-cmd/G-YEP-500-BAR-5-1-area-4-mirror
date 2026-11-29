// Compares three OpenAPI descriptions: request bodies, response bodies and error answers.
import { readFileSync } from 'node:fs';

const [a, b, b2, c] = process.argv.slice(2).map((file) => JSON.parse(readFileSync(file, 'utf8')));
const variants = {
  'A hand-written decorators': a,
  'B plugin, default (*.dto.ts), nest build': b,
  'B2 plugin, all our files, nest build': b2,
  'C plugin, all our files, in Vitest': c,
};

const BODIES = ['RegisterBody', 'LoginBody', 'CreateWorkflowBody', 'UpdateWorkflowBody'];
const RESPONSES = ['PublicUserResponse', 'SessionResponse', 'WorkflowSummaryResponse', 'WorkflowResponse', 'RunResponse', 'ErrorResponse'];

function fields(document, name) {
  const schema = document.components?.schemas?.[name];
  if (!schema) return 'missing';
  const properties = Object.keys(schema.properties ?? {});
  return `${properties.length} (${properties.join(', ') || 'none'})`;
}

function rule(document, name, field, key) {
  return document.components?.schemas?.[name]?.properties?.[field]?.[key] ?? '-';
}

function errorStatuses(document) {
  let count = 0;
  for (const item of Object.values(document.paths)) {
    for (const operation of Object.values(item)) {
      count += Object.keys(operation.responses).filter((status) => /^[45]/.test(status)).length;
    }
  }
  return count;
}

for (const [label, document] of Object.entries(variants)) {
  console.log(label);
  for (const name of BODIES) console.log(`   request  ${name.padEnd(24)} fields: ${fields(document, name)}`);
  for (const name of RESPONSES) console.log(`   response ${name.padEnd(24)} fields: ${fields(document, name)}`);
  console.log(`   RegisterBody.password minLength: ${rule(document, 'RegisterBody', 'password', 'minLength')}, maxLength: ${rule(document, 'RegisterBody', 'password', 'maxLength')}`);
  console.log(`   RegisterBody.email format: ${rule(document, 'RegisterBody', 'email', 'format')}, example: ${rule(document, 'RegisterBody', 'email', 'example')}`);
  console.log(`   CreateWorkflowBody.definition: ${JSON.stringify(document.components?.schemas?.CreateWorkflowBody?.properties?.definition ?? '-')}`);
  console.log(`   documented error answers (4xx), all routes: ${errorStatuses(document)}`);
  console.log();
}
