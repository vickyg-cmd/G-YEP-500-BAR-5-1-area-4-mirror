import { NodeRegistry } from '../../src/nodes/node-registry.js';
import type { NodeType, Service } from '../../src/nodes/node-type.js';
import { registeredServices } from '../../src/nodes/registered-services.js';

function reaction(id: string, publishes: string[] = []): NodeType {
  return {
    id,
    kind: 'reaction',
    description: 'A test node',
    parameters: {},
    publishes,
    validateParameters: () => [],
    execute: () => Promise.resolve({}),
  };
}

function service(id: string, ...nodeTypes: NodeType[]): Service {
  return { id, name: id, description: 'A test service', nodeTypes };
}

describe('NodeRegistry', () => {
  it('accepts the services of the server', () => {
    expect(() => new NodeRegistry(registeredServices)).not.toThrow();
  });

  it('finds a node type by its id, and nothing for an unknown id', () => {
    const registry = new NodeRegistry([service('log', reaction('log.write'))]);

    expect(registry.findNodeType('log.write')?.kind).toBe('reaction');
    expect(registry.findNodeType('log.erase')).toBeUndefined();
    expect(registry.findNodeType('__proto__')).toBeUndefined();
  });

  it.each([
    ['the same service twice', [service('log'), service('log')], 'twice'],
    [
      'the same node type twice',
      [service('log', reaction('log.write'), reaction('log.write'))],
      'twice',
    ],
    ['an invalid service id', [service('My Log')], 'Invalid service id'],
    [
      'a node type named after another service',
      [service('log', reaction('mail.write'))],
      'must be "log.<name>"',
    ],
    [
      'a published key a placeholder cannot write',
      [service('log', reaction('log.write', ['line-id']))],
      'invalid key "line-id"',
    ],
  ])('refuses %s', (_case, services, message) => {
    expect(() => new NodeRegistry(services)).toThrow(message);
  });
});
