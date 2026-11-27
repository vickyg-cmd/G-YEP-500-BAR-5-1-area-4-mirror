// The only syntax a user can write to reuse an earlier node's data: {{ <node id>.<key> }}.
// It is a closed grammar checked by a regular expression. Nothing in it is ever evaluated.

/** One placeholder: two braces, anything without braces inside, two braces. */
export const PLACEHOLDER = /\{\{([^{}]*)\}\}/g;

/** Lowercase ASCII identifiers only: no brackets, no calls, no operators, no "__proto__". */
export const KEY_PATH = /^([a-z][a-z0-9_]*)\.([a-z][a-z0-9_]*)$/;

export interface KeyPath {
  node: string;
  key: string;
}

export interface ParsedText {
  paths: KeyPath[];
  /** Placeholders that do not follow the grammar, as written by the user. */
  malformed: string[];
}

export function parseKeyPath(text: string): KeyPath | undefined {
  const match = KEY_PATH.exec(text.trim());
  return match ? { node: match[1]!, key: match[2]! } : undefined;
}

export function parseText(text: string): ParsedText {
  const paths: KeyPath[] = [];
  const malformed: string[] = [];
  for (const match of text.matchAll(PLACEHOLDER)) {
    const path = parseKeyPath(match[1]!);
    if (path) paths.push(path);
    else malformed.push(match[0]);
  }
  // Braces left after removing complete placeholders are unclosed or nested ones.
  const rest = text.replace(PLACEHOLDER, '');
  if (rest.includes('{{') || rest.includes('}}'))
    malformed.push('unclosed or nested braces');
  return { paths, malformed };
}
