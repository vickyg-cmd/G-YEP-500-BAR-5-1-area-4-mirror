import type { NodeType, Service } from '../nodes/node-type.js';
import {
  ABOUT_VERSION,
  type AboutNodeTypeResponse,
  type AboutResponse,
} from './about.responses.js';

// about.json is built from the registered services only: there is no second list.
export function describeServices(services: readonly Service[]): AboutResponse {
  return {
    version: ABOUT_VERSION,
    services: services.map((service) => ({
      id: service.id,
      name: service.name,
      description: service.description,
      actions: describeNodeTypes(service, 'trigger'),
      reactions: describeNodeTypes(service, 'reaction'),
    })),
  };
}

// Only these fields are copied, so nothing else of a node can reach a client.
function describeNodeTypes(
  service: Service,
  kind: NodeType['kind'],
): AboutNodeTypeResponse[] {
  return service.nodeTypes
    .filter((nodeType) => nodeType.kind === kind)
    .map((nodeType) => ({
      id: nodeType.id,
      description: nodeType.description,
      parameters: Object.entries(nodeType.parameters).map(
        ([name, parameter]) => ({
          name,
          description: parameter.description,
          required: parameter.required,
        }),
      ),
      publishes: [...nodeType.publishes],
    }));
}
