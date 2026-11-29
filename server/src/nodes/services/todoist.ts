import type { Service } from '../node-type.js';

export const todoistService: Service = {
  id: 'todoist',
  name: 'Todoist',
  description: 'A to-do list.',
  nodeTypes: [
    {
      id: 'todoist.create_task',
      kind: 'reaction',
      description: 'Create a task',
      parameters: {
        content: { description: 'Text of the task', required: true },
        due: {
          description: 'Due date in words, such as "tomorrow"',
          required: false,
        },
      },
      publishes: ['task_id', 'url'],
      validateParameters: () => [],
      // The call to Todoist comes with #66.
      execute: () =>
        Promise.reject(new Error('todoist.create_task is not written yet')),
    },
  ],
};
