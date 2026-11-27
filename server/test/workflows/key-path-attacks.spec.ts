// Corpus of hostile placeholders: each states what it tries to do, and must be refused at save time.
// Then the runtime side: substitution inserts data only and never evaluates it.

import { validateWorkflow } from '../../src/workflows/definition/validate-workflow.js';
import { substitute } from '../../src/workflows/definition/substitute.js';
import { catalogue, send, trigger } from './fixtures.js';

const corpus: [payload: string, attempt: string][] = [
  ['{{ __proto__.polluted }}', 'reach the prototype of the values object'],
  ['{{ trigger.__proto__ }}', 'read the prototype of the trigger values'],
  ['{{ trigger.constructor }}', 'reach the Object constructor'],
  [
    '{{ constructor.constructor }}',
    'reach the Function constructor, then run code',
  ],
  ['{{ trigger.tostring }}', 'call an inherited method'],
  ['{{ trigger.hasownproperty }}', 'read an inherited property'],
  ['{{ trigger.subject | eval }}', 'pipe the value into a filter'],
  [
    "{{ trigger['subject'] }}",
    'use bracket access, which allows any property name',
  ],
  ['{{ trigger["subject"] }}', 'use bracket access with double quotes'],
  ['{{ trigger.subject() }}', 'call the value as a function'],
  ['{{ trigger.subject + 1 }}', 'evaluate an expression'],
  ['{{ trigger.subject.length }}', 'walk deeper than one key'],
  ['{{ process.env }}', 'read the server environment'],
  ['{{ this.constructor }}', 'reach the evaluation context'],
  ['{{ globalthis.process }}', 'reach the global object'],
  ['{{ require.main }}', 'reach the module system'],
  ['{{ TRIGGER.SUBJECT }}', 'bypass checks with another case'],
  ['{{ triggеr.subject }}', 'use a Cyrillic "е" that looks like a Latin "e"'],
  ['{{ trigger..subject }}', 'use an empty segment'],
  ['{{ .subject }}', 'use an empty node id'],
  ['{{ trigger.sub ject }}', 'hide a second token after a space'],
  [
    '{{ {{ trigger.subject }} }}',
    'nest placeholders to get a second evaluation',
  ],
  ['{{ trigger.subject }} }}', 'leave stray braces for a later pass'],
  ['{{ trigger.subject', 'leave a placeholder open'],
  [
    '{{ ${process.exit()} }}',
    'use JavaScript template syntax inside a placeholder',
  ],
];

describe('save time: hostile placeholders are refused', () => {
  it.each(corpus)('%s (tries to %s)', (payload) => {
    const result = validateWorkflow(
      { trigger, steps: [send('a', payload)] },
      catalogue,
    );
    expect(result.ok).toBe(false);
    if (!result.ok)
      expect(
        result.errors.every(
          (error) => error.path === 'steps[0].params.message',
        ),
      ).toBe(true);
  });

  it('the corpus holds at least 20 payloads', () => {
    expect(corpus.length).toBeGreaterThanOrEqual(20);
  });
});

describe('run time: substitution inserts data only', () => {
  const values = (subject: string) =>
    new Map([
      [
        'trigger',
        new Map([
          ['subject', subject],
          ['secret', 'SHOULD-NOT-APPEAR'],
        ]),
      ],
    ]);

  it.each([
    ['a value that looks like a placeholder', '{{ trigger.secret }}'],
    ['JavaScript template syntax', '${process.exit(1)}'],
    ['String.replace patterns', "$& $1 $' $`"],
    ['HTML', '<script>alert(1)</script>'],
  ])('inserts %s exactly as received, once', (_label, subject) => {
    expect(
      substitute('Subject: {{ trigger.subject }}', values(subject)),
    ).toEqual({ ok: true, text: `Subject: ${subject}` });
  });

  it('replaces every placeholder of the text', () => {
    expect(
      substitute('{{ trigger.subject }} / {{trigger.subject}}', values('x')),
    ).toEqual({ ok: true, text: 'x / x' });
  });

  it('a missing value is reported by path, deterministically, and nothing is sent', () => {
    const run = new Map([['trigger', new Map([['subject', 'x']])]]);
    expect(
      substitute(
        '{{ trigger.subject }} {{ save.link }} {{ trigger.body }}',
        run,
      ),
    ).toEqual({ ok: false, missing: ['save.link', 'trigger.body'] });
  });

  it('an inherited property name is a missing value, not a function', () => {
    expect(substitute('{{ trigger.constructor }}', values('x'))).toEqual({
      ok: false,
      missing: ['trigger.constructor'],
    });
  });

  it('text outside the grammar is left as it is', () => {
    expect(substitute("{{ trigger['subject'] }}", values('x'))).toEqual({
      ok: true,
      text: "{{ trigger['subject'] }}",
    });
  });
});
