import { callServer } from '../api/api-client.ts';

export interface CatalogueParameter {
  name: string;
  description: string;
  required: boolean;
}

export interface CatalogueNodeType {
  id: string;
  description: string;
  parameters: CatalogueParameter[];
  publishes: string[];
}

export interface CatalogueService {
  id: string;
  name: string;
  description: string;
  actions: CatalogueNodeType[];
  reactions: CatalogueNodeType[];
}

export interface Catalogue {
  version: number;
  services: CatalogueService[];
}

export interface NodeTypeChoice {
  serviceName: string;
  nodeType: CatalogueNodeType;
}

export function fetchCatalogue(): Promise<Catalogue> {
  return callServer<Catalogue>('/about.json');
}

export function listActions(catalogue: Catalogue): NodeTypeChoice[] {
  return catalogue.services.flatMap((service) =>
    service.actions.map((nodeType) => ({ serviceName: service.name, nodeType })),
  );
}

export function listReactions(catalogue: Catalogue): NodeTypeChoice[] {
  return catalogue.services.flatMap((service) =>
    service.reactions.map((nodeType) => ({
      serviceName: service.name,
      nodeType,
    })),
  );
}

export function findNodeType(
  catalogue: Catalogue,
  nodeTypeId: string,
): CatalogueNodeType | undefined {
  return catalogue.services
    .flatMap((service) => [...service.actions, ...service.reactions])
    .find((nodeType) => nodeType.id === nodeTypeId);
}
