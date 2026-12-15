import type { Texts } from '../translations/english.ts';
import { TRIGGER_ID, splitKeyPath } from './workflow-draft.ts';

const WORDS_IN_CAPITALS = new Set(['id', 'url', 'api']);

export function describeKeyPath(
  keyPath: string,
  texts: Texts,
): { name: string; source: string } {
  const { nodeId, key } = splitKeyPath(keyPath);
  const source =
    nodeId === TRIGGER_ID
      ? texts.builderPage.fromTrigger
      : texts.builderPage.fromStep(nodeId);
  return { name: toReadableName(key), source };
}

export function toReadableName(key: string): string {
  const words = key
    .split('_')
    .map((word) => (WORDS_IN_CAPITALS.has(word) ? word.toUpperCase() : word));
  const sentence = words.join(' ');
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}
