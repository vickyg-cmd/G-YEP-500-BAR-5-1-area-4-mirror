import type { NodeCatalogue } from '../workflows/definition/workflow-definition.js';
import type { NodeType, Service } from './node-type.js';

const SERVICE_ID = /^[a-z][a-z0-9_]*$/;
const NODE_NAME = /^[a-z][a-z0-9_]*$/;
const KEY_NAME = /^[a-z][a-z0-9_]*$/;

// The only list of services and node types in the server. It is built once, when
// the server starts. A mistake in a declaration stops the start with a clear
// message, instead of failing later during a run.
export class NodeRegistry {
  private readonly nodeTypesById = new Map<string, NodeType>();

  constructor(private readonly services: readonly Service[]) {
    const serviceIds = new Set<string>();
    for (const service of services) {
      if (!SERVICE_ID.test(service.id)) {
        throw new Error(`Invalid service id "${service.id}"`);
      }
      if (serviceIds.has(service.id)) {
        throw new Error(`Service "${service.id}" is registered twice`);
      }
      serviceIds.add(service.id);
      for (const nodeType of service.nodeTypes) {
        this.register(service, nodeType);
      }
    }
  }

  listServices(): readonly Service[] {
    return this.services;
  }

  findNodeType(id: string): NodeType | undefined {
    return this.nodeTypesById.get(id);
  }

  /** What the workflow validator needs to know about every node type. */
  get catalogue(): NodeCatalogue {
    return this.nodeTypesById;
  }

  private register(service: Service, nodeType: NodeType) {
    const prefix = `${service.id}.`;
    if (
      !nodeType.id.startsWith(prefix) ||
      !NODE_NAME.test(nodeType.id.slice(prefix.length))
    ) {
      throw new Error(
        `Invalid node type id "${nodeType.id}": it must be "${prefix}<name>"`,
      );
    }
    if (this.nodeTypesById.has(nodeType.id)) {
      throw new Error(`Node type "${nodeType.id}" is registered twice`);
    }
    // A key that a placeholder cannot write could never be read.
    for (const key of nodeType.publishes) {
      if (!KEY_NAME.test(key)) {
        throw new Error(`Node type "${nodeType.id}": invalid key "${key}"`);
      }
    }
    this.nodeTypesById.set(nodeType.id, nodeType);
  }
}
