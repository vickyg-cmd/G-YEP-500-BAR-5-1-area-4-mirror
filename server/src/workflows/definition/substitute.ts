// Runtime substitution, proposed to the engine (#64): data only, one pass, never evaluated.

import { PLACEHOLDER, parseKeyPath } from './key-path.js';

/** Values published so far in this run: node id -> key -> value. */
export type RunValues = ReadonlyMap<string, ReadonlyMap<string, string>>;

export type SubstitutionResult =
  | { ok: true; text: string }
  /** Deterministic rule for a missing value: the node does not run, and the run says which paths were missing. */
  | { ok: false; missing: string[] };

export function substitute(
  template: string,
  values: RunValues,
): SubstitutionResult {
  const missing: string[] = [];
  // One pass: a value that itself looks like "{{ a.b }}" is inserted as text, not substituted again.
  // A replacer function is used, so "$&" or "$1" inside a value is not interpreted by String.replace.
  const text = template.replace(PLACEHOLDER, (whole, inner: string) => {
    const path = parseKeyPath(inner);
    if (!path) return whole;
    const value = values.get(path.node)?.get(path.key);
    if (value === undefined) {
      missing.push(`${path.node}.${path.key}`);
      return whole;
    }
    return value;
  });
  return missing.length > 0 ? { ok: false, missing } : { ok: true, text };
}
