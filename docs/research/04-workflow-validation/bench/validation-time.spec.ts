// Run: npm run bench, then read bench/result.txt. Time to validate one workflow, by number of reactions (median of 200).
import os from 'node:os';
import { writeFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { validateWorkflow } from '../src/validate-workflow.js';
import { catalogue, send, trigger } from '../test/fixtures.js';

it('validation time by workflow size', () => {
  const lines = [`Machine: ${os.cpus()[0]!.model}, Node ${process.version}, ${new Date().toISOString()}`];
  for (const reactions of [1, 4, 20, 200, 2000]) {
    const steps = Array.from({ length: reactions }, (_, i) =>
      send(`node_${i}`, i === 0 ? '{{ trigger.subject }}' : `{{ node_${i - 1}.message_id }}`));
    const workflow = { trigger, steps };
    const times: number[] = [];
    for (let run = 0; run < 200; run++) {
      const start = performance.now();
      expect(validateWorkflow(workflow, catalogue).ok).toBe(true);
      times.push(performance.now() - start);
    }
    times.sort((a, b) => a - b);
    lines.push(`${String(reactions).padStart(5)} reactions: ${times[100]!.toFixed(3)} ms`);
  }
  writeFileSync('bench/result.txt', lines.join('\n') + '\n');
});
