import type { Service } from '../node-type.js';

const TODOIST_API = 'https://api.todoist.com/api/v1';
const TIMEOUT_MS = 10_000;

function getToken(): string {
  const token = process.env.TODOIST_API_TOKEN;
  if (!token) {
    throw new Error('TODOIST_API_TOKEN environment variable is not set');
  }
  return token;
}

async function todoistFetch(
  method: string,
  path: string,
  body?: Record<string, string>,
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${TODOIST_API}${path}`, {
      method,
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${getToken()}`,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.ok) {
      throw new Error(`Todoist answered ${response.status} ${response.statusText}`);
    }
    // 204 No Content has no body
    if (response.status === 204) return {};
    return response.json();
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error(`Todoist did not answer within ${TIMEOUT_MS / 1000} seconds`);
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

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
      execute: async ({ content, due }) => {
        const body: Record<string, string> = { content: content! };
        if (due) body['due_string'] = due;
        const task = (await todoistFetch('POST', '/tasks', body)) as {
          id: string;
          url?: string;
        };
        const url = task.url ?? `https://app.todoist.com/app/task/${task.id}`;
        return { task_id: task.id, url };
      },
    },
    {
      id: 'todoist.close_task',
      kind: 'reaction',
      description: 'Mark a task as done',
      parameters: {
        task_id: { description: 'Id of the task to close', required: true },
      },
      publishes: [],
      validateParameters: () => [],
      execute: async ({ task_id }) => {
        await todoistFetch('POST', `/tasks/${encodeURIComponent(task_id!)}/close`);
        return {};
      },
    },
  ],
};
