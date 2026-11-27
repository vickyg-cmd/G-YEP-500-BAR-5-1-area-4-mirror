// Property-based tests: fast-check generates thousands of workflows and checks rules that must always hold.

import fc from 'fast-check';
import { validateWorkflow } from '../../src/workflows/definition/validate-workflow.js';
import { catalogue, send, trigger } from './fixtures.js';

const RUNS = { numRuns: 2000 };

/** A well-formed workflow: every placeholder points to a node that runs earlier on the same path. */
const wellFormed = fc
  .record({
    steps: fc.nat({ max: 8 }),
    hasCondition: fc.boolean(),
    thenCount: fc.nat({ max: 5 }),
    elseCount: fc.nat({ max: 5 }),
    pick: fc.array(fc.nat(), { minLength: 30, maxLength: 30 }),
  })
  .filter(({ steps, hasCondition, thenCount, elseCount }) =>
    hasCondition
      ? steps + thenCount + elseCount > 0 && thenCount + elseCount > 0
      : steps > 0,
  )
  .map(({ steps, hasCondition, thenCount, elseCount, pick }) => {
    let n = 0;
    const reference = (visible: string[]) => {
      const node = visible[pick[n++ % pick.length]! % visible.length]!;
      return node === 'trigger'
        ? '{{ trigger.subject }}'
        : `{{ ${node}.message_id }}`;
    };
    const chain = (prefix: string, count: number, visible: string[]) => {
      const nodes = [];
      const seen = [...visible];
      for (let i = 0; i < count; i++) {
        nodes.push(send(`${prefix}_${i}`, `see ${reference(seen)}`));
        seen.push(`${prefix}_${i}`);
      }
      return nodes;
    };
    const main = chain('step', steps, ['trigger']);
    const visible = ['trigger', ...main.map((node) => node.id)];
    return {
      trigger,
      steps: main,
      ...(hasCondition && {
        condition: {
          left: 'trigger.subject',
          operator: 'contains',
          right: 'x',
          then: chain('then', thenCount, visible),
          else: chain('else', elseCount, visible),
        },
      }),
    };
  });

describe('properties', () => {
  it('never throws, whatever JSON it receives', () => {
    fc.assert(
      fc.property(fc.jsonValue(), (input) => {
        validateWorkflow(input, catalogue);
      }),
      RUNS,
    );
  });

  it('never throws on objects that look like workflows with random content', () => {
    const anything = fc.anything({
      withNullPrototype: true,
      withObjectString: true,
    });
    fc.assert(
      fc.property(
        fc.record(
          { trigger: anything, steps: anything, condition: anything },
          { requiredKeys: [] },
        ),
        (input) => {
          validateWorkflow(input, catalogue);
        },
      ),
      RUNS,
    );
  });

  it('accepts every well-formed workflow, whatever its size', () => {
    fc.assert(
      fc.property(wellFormed, (workflow) => {
        expect(validateWorkflow(workflow, catalogue)).toEqual({
          ok: true,
          workflow,
        });
      }),
      RUNS,
    );
  });

  it('refuses any well-formed workflow once a condition is nested in a branch', () => {
    fc.assert(
      fc.property(wellFormed, fc.boolean(), (workflow, inThen) => {
        const nested = {
          left: 'trigger.subject',
          operator: 'equals',
          right: 'y',
          then: [send('nested_a')],
          else: [],
        };
        const condition = workflow.condition ?? {
          left: 'trigger.subject',
          operator: 'equals',
          right: 'x',
          then: [],
          else: [],
        };
        const broken = {
          ...workflow,
          condition: {
            ...condition,
            [inThen ? 'then' : 'else']: [
              ...condition[inThen ? 'then' : 'else'],
              nested,
            ],
          },
        };
        expect(validateWorkflow(broken, catalogue).ok).toBe(false);
      }),
      RUNS,
    );
  });

  it('refuses any well-formed workflow once a node reads a node placed after it', () => {
    fc.assert(
      fc.property(
        wellFormed.filter((w) => w.steps.length >= 2),
        (workflow) => {
          const steps = workflow.steps.map((node) => ({
            ...node,
            params: { ...node.params },
          }));
          steps[0]!.params.message = `{{ ${steps[steps.length - 1]!.id}.message_id }}`;
          expect(validateWorkflow({ ...workflow, steps }, catalogue).ok).toBe(
            false,
          );
        },
      ),
      RUNS,
    );
  });
});
