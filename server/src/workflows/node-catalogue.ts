import type {
  NodeCatalogue,
  NodeTypeDescription,
} from './definition/workflow-definition.js';

export const NODE_CATALOGUE = Symbol('NodeCatalogue');

// Temporary: a stand-in for the node registry of #61, so workflows can be saved
// before it is merged. The names follow #62 (Timer) and the #66 proposal (Todoist).
// Delete this list once the registry provides the catalogue.
export const INTERIM_NODE_CATALOGUE: NodeCatalogue = new Map<
  string,
  NodeTypeDescription
>([
  [
    'timer.every_minutes',
    {
      kind: 'trigger',
      parameters: { minutes: { required: true } },
      publishes: ['fired_at', 'weekday'],
    },
  ],
  [
    'todoist.create_task',
    {
      kind: 'reaction',
      parameters: { content: { required: true }, due: { required: false } },
      publishes: ['task_id'],
    },
  ],
]);
