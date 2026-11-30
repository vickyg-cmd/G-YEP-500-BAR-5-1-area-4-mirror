import { Logger } from '@nestjs/common';
import type {
  NodeContext,
  NodeType,
  PublishedValues,
  ReactionType,
  Service,
} from '../nodes/node-type.js';
import { secondsBeforeRetry, type RetryPolicy } from './retry-policy.js';

export type Wait = (seconds: number) => Promise<void>;

const MILLISECONDS_PER_SECOND = 1000;

const logger = new Logger('Retries');

export function waitForSeconds(seconds: number): Promise<void> {
  return new Promise((resolve) =>
    setTimeout(resolve, seconds * MILLISECONDS_PER_SECOND),
  );
}

export function withRetries(
  services: readonly Service[],
  policy: RetryPolicy,
  wait: Wait = waitForSeconds,
): Service[] {
  return services.map((service) => ({
    ...service,
    nodeTypes: service.nodeTypes.map((nodeType) =>
      retryIfReaction(nodeType, policy, wait),
    ),
  }));
}

function retryIfReaction(
  nodeType: NodeType,
  policy: RetryPolicy,
  wait: Wait,
): NodeType {
  if (nodeType.kind !== 'reaction') {
    return nodeType;
  }
  return {
    ...nodeType,
    execute: (parameters, context) =>
      executeWithRetries(nodeType, parameters, context, policy, wait),
  };
}

async function executeWithRetries(
  reaction: ReactionType,
  parameters: Readonly<Record<string, string>>,
  context: NodeContext,
  policy: RetryPolicy,
  wait: Wait,
): Promise<PublishedValues> {
  let lastReason = 'unknown error';
  for (let attempt = 1; attempt <= policy.maxAttempts; attempt++) {
    try {
      return await reaction.execute(parameters, context);
    } catch (error) {
      lastReason = error instanceof Error ? error.message : 'unknown error';
      const failure = `${reaction.id}: attempt ${attempt} of ${policy.maxAttempts} failed: ${lastReason}`;
      if (attempt === policy.maxAttempts) {
        logger.warn(`${failure}. No attempt left`);
      } else {
        const seconds = secondsBeforeRetry(policy, attempt);
        logger.warn(`${failure}. Next attempt in ${seconds} s`);
        await wait(seconds);
      }
    }
  }
  throw new Error(`failed after ${policy.maxAttempts} attempts: ${lastReason}`);
}
